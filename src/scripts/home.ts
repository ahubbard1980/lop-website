// The home page: the hero's five scenes, the Nexus Lord gallery and its
// dialogs, music and cues, and the drifting lights over the hero painting.
import './menu';
import { affinities, lords } from '../data/lords';
import { PLAY_URL } from '../data/site';
import { $, $$, icon, onBackdrop } from './dom';
import { setUpFilm } from './film';

const fullName = (id: string) => `${lords[id].name}, ${lords[id].title}`;

// Atmospheric motion stops for the visitor's reduced-motion setting or the
// hero's pause button; card and scene animations follow the same switch.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches;
const reduced = () => paused || motion.matches;

const hero = $('#game');
const gallery = $('#lords');
const fan = $('#fan');
const viewer = $<HTMLDialogElement>('#viewer');
const panel = $('#modal');

/** The affinity shown in the gallery, and the one whose painting fills the hero. */
let activeAffinity = 0;
let lead = 0;
let chosenLord = 'seris';
let ascended = false;

// The gallery's three cards stand 120 degrees apart on a ring, seen from the
// front. Choosing another turns the ring until that card is nearest.
const TURN_MS = 640;
/** In the affinity's roster order. */
let cards: HTMLButtonElement[] = [];
/** How far the ring is turned, in degrees: 120 times the roster index of the front card. */
let angle = 0;
/** The pending animation frame while the ring is turning, otherwise 0. */
let turning = 0;

const face = (id: string, back: boolean) =>
  `<div class="face" data-id="${id}"><img loading="lazy" src="/assets/cards/${id}${back ? '-ascended' : ''}.webp" alt="${fullName(id)}${back ? ' • Ascended' : ''}"></div>`;

// --- Hero
/** Features an affinity's first Lord, in the hero and in the gallery below. */
function chooseScene(i: number) {
  if (lead !== i) {
    cue('scene');
    if (!reduced()) {
      $('#sceneName').animate(
        [
          { opacity: 0.06, transform: 'translateY(7px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 480, easing: 'ease-out' },
      );
    }
  }
  lead = i;
  const a = affinities[i];
  $$('.panorama').forEach((pic, n) => pic.classList.toggle('active', i === n));
  $$('.portrait').forEach((p, n) => p.setAttribute('aria-pressed', String(i === n)));
  hero.style.setProperty('--tint', a.tint);
  $('#sceneName').textContent = fullName(a.cast[0]);
  chooseAffinity(i);
  drawLights();
}

// --- Gallery
function chooseAffinity(i: number) {
  activeAffinity = i;
  const a = affinities[i];
  gallery.style.setProperty('--sigil', a.tint);
  gallery.style.setProperty('--land', `url(/assets/art/${a.id}.webp)`);
  $$('#affinities button').forEach((btn, n) => btn.setAttribute('aria-pressed', String(n === i)));
  $('#roster').replaceChildren(
    ...a.cast.map((id) => {
      const btn = document.createElement('button');
      btn.textContent = lords[id].name;
      btn.onclick = () => {
        if (chosenLord === id) {
          if (ascended) flipLord();
          return;
        }
        cue('card');
        showLord(id);
      };
      return btn;
    }),
  );
  $('#affinityLore').textContent = a.lore;
  dealCards(a.cast);
  showLord(a.cast[0], false);
}

function dealCards(group: string[]) {
  stopTurning();
  cards = group.map((id) => {
    const btn = document.createElement('button');
    btn.className = 'card';
    btn.innerHTML = face(id, false);
    btn.onclick = () => {
      if (id !== chosenLord) {
        cue('card');
        showLord(id);
      } else if (!turning) {
        cue('card');
        showLarge();
      }
    };
    btn.onpointermove = (e) => {
      if (reduced() || e.pointerType === 'touch' || id !== chosenLord) return;
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--tilt-x', ((e.clientX - r.left) / r.width - 0.5) * 17 + 'deg');
      btn.style.setProperty('--tilt-y', ((e.clientY - r.top) / r.height - 0.5) * -13 + 'deg');
    };
    btn.onpointerleave = () => level(btn);
    return btn;
  });
  fan.replaceChildren(...cards);
}

/** Undoes the tilt toward the pointer. */
function level(card: HTMLElement) {
  card.style.removeProperty('--tilt-x');
  card.style.removeProperty('--tilt-y');
}

/** Brings a Lord of the current affinity to the front, on their original side. */
function showLord(id: string, animate = true) {
  const group = affinities[activeAffinity].cast;
  const at = group.indexOf(id);
  const previous = cards[group.indexOf(chosenLord)];
  if (animate && previous && chosenLord !== id) {
    level(previous);
    if (ascended) turnOver(previous, chosenLord, false);
    previous.classList.remove('shine');
  }
  chosenLord = id;
  ascended = false;
  $$('#roster button').forEach((btn, i) => btn.setAttribute('aria-pressed', String(group[i] === id)));

  // Read where the cards are before their places change.
  const from = animate && !reduced() ? cards.map(currentPose) : null;
  const places = [['chosen'], ['wing', 'right'], ['wing', 'left']];
  cards.forEach((btn, i) => {
    btn.classList.remove('chosen', 'wing', 'left', 'right');
    btn.classList.add(...places[(i - at + 3) % 3]);
    btn.setAttribute('aria-label', (i === at ? 'Inspect ' : 'Choose ') + fullName(group[i]));
  });
  if (from) {
    turnTo(at * 120, from);
  } else {
    stopTurning();
    angle = at * 120;
  }
  updateSummary();

  // Have the other side ready for the first flip.
  const otherFace = new Image();
  otherFace.fetchPriority = 'low';
  otherFace.src = `/assets/cards/${id}-ascended.webp`;
}

/** x and y in % of the card, rotation in degrees, scale, and how far back (0 front, 1 at the sides). */
type Pose = [x: number, y: number, rotation: number, scale: number, back: number];

const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** Matches .chosen, .right and .left in site.css at 0, 120 and -120 degrees. */
function ringPose(degrees: number): Pose {
  const side = Math.sin(radians(degrees)) / Math.sin(radians(120));
  const back = (1 - Math.cos(radians(degrees))) / 1.5;
  return [47 * side, 5 * back, 13 * side, 1 - 0.13 * back, back];
}

/** Where a card is now, including a hover or a turn already under way. */
function currentPose(card: HTMLElement): Pose {
  const { transform, filter } = getComputedStyle(card);
  const m = new DOMMatrix(transform);
  const brightness = Number(/brightness\(([\d.]+)\)/.exec(filter)?.[1] ?? 1);
  return [
    (m.e / card.offsetWidth) * 100,
    (m.f / card.offsetHeight) * 100,
    (Math.atan2(m.b, m.a) * 180) / Math.PI,
    Math.hypot(m.a, m.b),
    (1 - brightness) / 0.3,
  ];
}

/** Turns the ring the short way round to `target`. */
function turnTo(target: number, from: Pose[]) {
  const start = angle;
  const distance = ((((target - start + 180) % 360) + 360) % 360) - 180;
  // A card lifted by the pointer starts off the ring, and eases back onto it.
  const lift = from.map((pose, i) => ringPose(i * 120 - start).map((v, n) => pose[n] - v));
  // Ease in as well as out, unless it was moving already.
  const moving = turning !== 0;
  const ease = (t: number) => {
    if (moving) return 1 - (1 - t) ** 3;
    return t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
  };
  cancelAnimationFrame(turning);
  fan.classList.add('turning');

  // A slow frame, as the first turn can have, pauses the cards; they never skip ahead.
  let turned = 0;
  let lastStep = 0;
  const step = (now: number) => {
    turned += lastStep ? Math.min(34, now - lastStep) : 0;
    lastStep = now;
    const t = turned / TURN_MS;
    if (t >= 1) {
      angle = target;
      stopTurning();
      return;
    }
    const eased = ease(t);
    angle = start + distance * eased;
    cards.forEach((card, i) => {
      const at = i * 120 - angle;
      const [x, y, rotation, scale, back] = ringPose(at).map((v, n) => v + lift[i][n] * (1 - eased));
      card.style.transform = `translate(${x}%,${y}%) rotate(${rotation}deg) scale(${scale})`;
      card.style.filter = `saturate(${1 - 0.16 * back}) brightness(${1 - 0.3 * back})`;
      card.style.zIndex = String(101 + Math.round(100 * Math.cos(radians(at))));
    });
    turning = requestAnimationFrame(step);
  };
  turning = requestAnimationFrame(step);
}

/** Hands the cards back to site.css, which holds them where the ring comes to rest. */
function stopTurning() {
  cancelAnimationFrame(turning);
  turning = 0;
  fan.classList.remove('turning');
  for (const { style } of cards) style.transform = style.filter = style.zIndex = '';
}

function updateSummary() {
  const { name, title, lore, ascendedLore, goal, ultimate } = lords[chosenLord];
  const { story, quote } = ascended ? ascendedLore : lore;
  const unlock = ultimate
    ? 'You can use your once-per-game Ultimate starting next turn.'
    : 'Ascending takes no Action and doesn’t refresh your Lord Action.';
  $('#description').innerHTML =
    `<h3>${name}<span>${title}</span></h3><p>${story}</p><blockquote>${quote}</blockquote>` +
    `<div class="label">${ascended ? 'Ascended' : 'How to ascend'}</div><p style="margin-top:2px">${ascended ? unlock : goal}</p>`;
  $('#flip span').textContent = ascended ? 'Show original side' : 'Show Ascended side';
}

/** Turns a card over: the old face swings away as the new one swings in. */
function turnOver(el: HTMLElement, id: string, back: boolean) {
  // Keep the current face when a second click lands during the flip.
  while (el.children.length > 1) el.firstElementChild!.remove();
  const previous = $('.face', el);
  previous.getAnimations().forEach((a) => a.cancel());
  el.insertAdjacentHTML('beforeend', face(id, back));
  const next = el.lastElementChild!;
  $<HTMLImageElement>('img', next).loading = 'eager';
  if (reduced()) {
    previous.remove();
    return;
  }
  next.animate(
    [{ transform: 'perspective(1000px) rotateY(-90deg)' }, { transform: 'perspective(1000px) rotateY(0deg)' }],
    { duration: 275, delay: 185, easing: 'ease-out', fill: 'backwards' },
  );
  previous
    .animate(
      [{ transform: 'perspective(1000px) rotateY(0deg)' }, { transform: 'perspective(1000px) rotateY(90deg)' }],
      { duration: 190, easing: 'ease-in', fill: 'forwards' },
    )
    .finished.then(
      () => previous.remove(),
      () => {},
    );
  // Restart the glint.
  el.classList.remove('shine');
  void el.offsetWidth;
  el.classList.add('shine');
}

/** Flips the chosen Lord, in the gallery and in the large view if it's open. */
function flipLord() {
  ascended = !ascended;
  cue('flip');
  turnOver($('.chosen', fan), chosenLord, ascended);
  updateSummary();
  if (viewer.open && document.querySelector('#bigCard')) {
    turnOver($('#bigCard'), chosenLord, ascended);
    $('#flipLarge span').textContent = $('#flip span').textContent;
    $('#largeSummary').textContent = largeSummary();
  }
}

$('#flip').onclick = flipLord;
$('#inspect').onclick = showLarge;
$('#deck').onclick = () => showDeck(chosenLord);
$('#sceneName').onclick = () => chooseAffinity(lead);

// The hero's portraits and paintings, and the gallery's affinity buttons.
affinities.forEach((a, i) => {
  const lord = a.cast[0];
  const art = `/assets/art/${lord}.webp`;
  const portrait = document.createElement('button');
  portrait.className = 'portrait';
  portrait.style.cssText = `--thumb:url(${art});--zoom:${a.zoom};--pos:${a.pos}`;
  portrait.setAttribute('aria-label', `Feature ${fullName(lord)} (${a.title})`);
  portrait.title = `${fullName(lord)} · ${a.title}`;
  portrait.onclick = () => chooseScene(i);
  $('#portraits').append(portrait);

  const btn = document.createElement('button');
  btn.innerHTML = icon(a.id) + a.title;
  btn.style.setProperty('--hue', a.tint);
  btn.onclick = () => {
    cue('scene');
    chooseAffinity(i);
  };
  $('#affinities').append(btn);

  // The first painting is in the page already.
  if (!i) return;
  const img = new Image();
  img.className = 'panorama';
  img.alt = '';
  img.decoding = 'async';
  img.fetchPriority = 'low';
  img.src = art;
  $('#paintings').append(img);
});

// --- Dialogs
function openModal(html: string, mode: string) {
  panel.innerHTML = html;
  viewer.className = mode;
  if (!viewer.open) viewer.showModal();
  document.body.classList.add('locked');
  viewer.scrollTop = 0;
  $('#closeDialog').focus({ preventScroll: true });
}
$('#closeDialog').onclick = () => viewer.close();
viewer.addEventListener('close', () => {
  document.body.classList.remove('locked');
  panel.replaceChildren();
});
viewer.addEventListener('click', (e) => {
  if (onBackdrop(viewer, e)) viewer.close();
});

const largeSummary = () => lords[chosenLord][ascended ? 'payoff' : 'play'];

function showLarge() {
  openModal(
    `<h2 id="dialog-title">${fullName(chosenLord)}</h2>` +
      `<button id="bigCard" class="card chosen" aria-label="Turn card over">${face(chosenLord, ascended)}</button>` +
      `<button class="link-button" id="flipLarge">${icon('turn-symbol')}<span>${$('#flip span').textContent}</span></button>` +
      `<p id="largeSummary" class="modal-text" aria-live="polite">${largeSummary()}</p>` +
      '<small>Playtest artwork • See the game client for current card text.</small>',
    'inspection',
  );
  $('#bigCard').onclick = flipLord;
  $('#flipLarge').onclick = flipLord;
}

function showDeck(id: string) {
  openModal(
    `<div class="kicker"><i></i>Starter deck<i></i></div><h2 id="dialog-title">${fullName(id)}</h2>` +
      `<div class="mini-card card">${face(id, false)}</div>` +
      `<p class="modal-text">In the game client, choose <strong>Starter Deck</strong>, then select <strong>${fullName(id)}</strong>. Use <strong>Goldfish</strong> to practice solo or <strong>Online</strong> to play a friend with a room code.</p>` +
      `<a class="action gold" target="_blank" rel="noopener" href="${PLAY_URL}">${icon('swords')}Open game client</a>`,
    'deck-modal',
  );
}

// --- Navigation: marks the section in view
const localLinks = $$<HTMLAnchorElement>('#nav a[href^="#"]');
function markCurrent() {
  const current = localLinks.filter((a) => $(a.hash).getBoundingClientRect().top < innerHeight * 0.4).pop() ?? localLinks[0];
  localLinks.forEach((a) => {
    a.classList.toggle('current', a === current);
    if (a === current) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll', markCurrent, { passive: true });
markCurrent();

// --- Sound: off until the visitor turns it on
let audible = false;
let context: AudioContext | undefined;
let fade = 0;
const music = $<HTMLAudioElement>('#music');
const MUSIC_VOLUME = 0.48;

const CUES = {
  flip: [293.66, 440, 587.33],
  scene: [146.83, 220, 440],
  card: [220, 330],
};

/** A soft chime of two or three notes, one after the other. */
function cue(kind: keyof typeof CUES) {
  if (!audible || !context) return;
  const ctx = context;
  CUES[kind].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + 0.074 * i;
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.033, t + 0.032);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.13);
  });
}

function soundState(on: boolean) {
  audible = on;
  $('#sound').setAttribute('aria-pressed', String(on));
  $('#soundLabel').textContent = on ? 'Sound on' : 'Sound off';
}

$('#sound').onclick = async () => {
  clearInterval(fade);
  if (audible) {
    music.pause();
    soundState(false);
    context?.suspend();
    return;
  }
  try {
    if (window.AudioContext) context ??= new AudioContext();
    context?.resume();
    music.volume = 0;
    await music.play();
    soundState(true);
    fade = window.setInterval(() => {
      music.volume = Math.min(MUSIC_VOLUME, music.volume + 0.025);
      if (music.volume >= MUSIC_VOLUME) clearInterval(fade);
    }, 50);
  } catch {
    soundState(false);
    $('#soundLabel').textContent = 'Retry sound';
  }
};

// The film has its own soundtrack, so the music waits while it can be heard.
let hushed = false;
setUpFilm({
  on: () => audible,
  hushMusic: (quiet) => {
    if (quiet === hushed) return;
    hushed = quiet;
    if (quiet) music.pause();
    else if (audible) music.play().catch(() => {});
  },
});

// --- Lights: they drift apart from the painting, in each affinity's own color
const canvas = $<HTMLCanvasElement>('#sparks');
const ctx = canvas.getContext('2d')!;
let width = 0;
let height = 0;
let visible = true;
let frame = 0;
let elapsed = 0;
let last = 0;

const lights = affinities.map(({ tint }) => {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 28;
  const g = sprite.getContext('2d')!;
  const bloom = g.createRadialGradient(14, 14, 1, 14, 14, 13);
  bloom.addColorStop(0, tint + 'bd');
  bloom.addColorStop(0.36, tint + '57');
  bloom.addColorStop(1, tint + '00');
  g.fillStyle = bloom;
  g.fillRect(0, 0, 28, 28);
  g.fillStyle = tint;
  g.beginPath();
  g.ellipse(14, 14, 2.1, 3.7, 0.7, 0, Math.PI * 2);
  g.fill();
  return sprite;
});
const particles = Array.from({ length: 118 }, () => ({
  x: Math.random(),
  y: Math.random(),
  s: 0.35 + Math.random() ** 2 * 1.7,
  speed: 6 + Math.random() * 20,
  t: 6.28 * Math.random(),
}));

function sizeCanvas() {
  width = hero.clientWidth;
  height = hero.clientHeight;
  const scale = Math.min(window.devicePixelRatio || 1, 1.65);
  canvas.width = width * scale;
  canvas.height = height * scale;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawLights();
  markCurrent();
}

function drawLights() {
  ctx.clearRect(0, 0, width, height);
  // Arcane's fall like snow; the others rise.
  const direction = affinities[lead].id === 'arcane' ? 1 : -1;
  for (const p of particles.slice(0, Math.ceil(width / 10))) {
    const y = (p.y * height + direction * elapsed * p.speed + height * 1000) % height;
    const x = (p.x * width + Math.sin(elapsed * 0.45 + p.t) * 13 + elapsed * p.speed * 0.38 + width) % width;
    const edge = Math.min(1, y / 130, (height - y) / 65);
    // Fainter behind the title and copy.
    const strength = x < width * 0.5 && y < height * 0.67 ? 0.21 : 0.9;
    ctx.globalAlpha = (0.53 + Math.sin(elapsed * 1.5 + p.t) * 0.42) * strength * edge;
    const r = p.s * 4.2;
    ctx.drawImage(lights[lead], x - r, y - r, r * 2, r * 2);
  }
}

function tick(now: number) {
  if (!visible || paused || document.hidden) {
    frame = 0;
    return;
  }
  if (now - last > 32) {
    elapsed += Math.min(0.07, (now - last) / 1000);
    last = now;
    drawLights();
  }
  frame = requestAnimationFrame(tick);
}

/** Starts the lights if they should be moving, and shows the pause button's state. */
function run() {
  const pause = $('button.pause');
  document.body.classList.toggle('paused', paused);
  pause.setAttribute('aria-pressed', String(paused));
  pause.setAttribute('aria-label', (paused ? 'Resume' : 'Pause') + ' atmospheric effects');
  if (!frame && !paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
}

$('button.pause').onclick = () => {
  paused = !paused;
  run();
};
motion.addEventListener('change', (e) => {
  paused = e.matches;
  run();
});
document.addEventListener('visibilitychange', run);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  run();
}).observe(hero);
addEventListener('resize', sizeCanvas, { passive: true });

chooseScene(0);
sizeCanvas();
run();
