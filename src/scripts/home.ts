// The home page: the hero's five scenes, the Nexus Lord gallery and its
// dialogs, and the hero's living paintings.
import './menu';
import { asset } from '../data/asset';
import { affinities, lords } from '../data/lords';
import { playAsUrl } from '../data/site';
import { bringToLife } from '../living/card';
import { drawAir } from '../living/heroAir';
import { liveHero } from '../living/heroArt';
import { setUpAscension } from './ascension';
import { $, $$, icon, onBackdrop } from './dom';
import { setUpFilm } from './film';
import { setUpInspector } from './inspector';
import { chimesOn, cue, hush, isSilenced, onSound, readyVoice, setSound, soundAscension } from './sound';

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
  `<div class="face" data-id="${id}"><img loading="lazy" src="${asset('cards', `${id}${back ? '-ascended' : ''}.webp`)}" alt="${fullName(id)}${back ? ' • Ascended' : ''}"></div>`;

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
  $$('#paintings img').forEach((pic, n) => pic.classList.toggle('active', i === n));
  art?.show(a.cast[0]);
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
  gallery.style.setProperty('--land', `url(${asset('art', `${a.id}.webp`)})`);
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
        ascend();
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
    btn.setAttribute('aria-label', (i === at ? 'Ascend ' : 'Choose ') + fullName(group[i]));
  });
  if (from) {
    turnTo(at * 120, from);
  } else {
    stopTurning();
    angle = at * 120;
  }
  wake();
  updateSummary();
  readyVoice(id);

  // Have the other side ready for the first flip.
  const otherFace = new Image();
  otherFace.fetchPriority = 'low';
  otherFace.src = asset('cards', `${id}-ascended.webp`);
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
  $('#flip span').textContent = ascended ? 'Show original side' : `Ascend ${name}`;
  $('#flip use').setAttribute('href', ascended ? '#turn-symbol' : '#spark');
  $('#deck span').textContent = `Play as ${name}`;
  $<HTMLAnchorElement>('#deck').href = playAsUrl(chosenLord);
  gallery.classList.toggle('awakened', ascended);
}

/** Stops the painting on the gallery's card, when it's moving. */
let sleep: (() => void) | undefined;
let galleryInView = false;

/** An Ascended card's painting moves while it can be seen, and nothing covers it. */
function wake() {
  sleep?.();
  sleep = undefined;
  if (!ascended || !galleryInView || reduced() || viewer.open || ascension.isOpen()) return;
  sleep = bringToLife($('.chosen', fan).lastElementChild as HTMLElement, chosenLord);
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

/** Flips the gallery's card. */
function flipLord(chime = true) {
  ascended = !ascended;
  if (chime) {
    hush();
    if (!ascended) cue('flip');
    else if (chimesOn()) soundAscension(chosenLord, undefined, true);
  }
  turnOver($('.chosen', fan), chosenLord, ascended);
  wake();
  updateSummary();
}

const ascension = setUpAscension({ reduced, face, onClose: wake });
/** Opens the Ascension, full screen. A Lord who has Ascended already goes straight there. */
function ascend() {
  const from = $('.chosen', fan).getBoundingClientRect();
  const settled = ascended;
  if (settled) cue('card');
  // The Ascension has its own sound.
  else flipLord(false);
  ascension.open(chosenLord, from, settled);
  wake();
}
$('#flip').onclick = () => (ascended ? flipLord() : ascend());
$('#inspect').onclick = () => {
  openInspector(chosenLord, ascended);
  wake();
};
$('#sceneName').onclick = () => chooseAffinity(lead);

// The hero's portraits and paintings, and the gallery's affinity buttons.
affinities.forEach((a, i) => {
  const lord = a.cast[0];
  const art = asset('art', `${lord}.webp`);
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
  img.dataset.lord = lord;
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

const openInspector = setUpInspector({ viewer, panel, openModal, reduced, face, turnOver, turned: (back) => back !== ascended && flipLord() });
viewer.addEventListener('close', wake);
new IntersectionObserver(([entry]) => {
  galleryInView = entry.isIntersecting;
  wake();
}).observe(fan);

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

// --- Sound
onSound(() => {
  $('#sound').setAttribute('aria-pressed', String(chimesOn()));
  $('#soundLabel').textContent = chimesOn() ? 'Sound on' : 'Sound off';
});
$('#sound').onclick = () => {
  setSound(!chimesOn());
  cue('scene');
};

setUpFilm(isSilenced);

// --- The hero's moving painting, and what's in its air
const art = liveHero($('#paintings'), (lord) => $<HTMLImageElement>(`img[data-lord="${lord}"]`, $('#paintings')));
const canvas = $<HTMLCanvasElement>('#sparks');
const ctx = canvas.getContext('2d')!;
let width = 0;
let height = 0;
let visible = true;
let frame = 0;
let elapsed = 20;
let last = 0;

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
  drawAir(ctx, affinities[lead].id, width, height, elapsed);
}

function tick(now: number) {
  if (!visible || paused || document.hidden) {
    frame = 0;
    return;
  }
  if (now - last > 11) {
    elapsed += Math.min(0.05, (now - last) / 1000);
    last = now;
    drawLights();
  }
  frame = requestAnimationFrame(tick);
}

/** Starts the hero if it should be moving, and shows the pause button's state. */
function run() {
  const pause = $('button.pause');
  document.body.classList.toggle('paused', paused);
  pause.setAttribute('aria-pressed', String(paused));
  pause.setAttribute('aria-label', (paused ? 'Resume' : 'Pause') + ' atmospheric effects');
  const going = !paused && visible && !document.hidden;
  art?.move(going);
  if (!frame && going) frame = requestAnimationFrame(tick);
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
