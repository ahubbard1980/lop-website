// A Nexus Lord's Ascension, full screen: the card lifts out of the gallery,
// turns over in a burst of its affinity's magic, and the Ascended side comes
// alive as the Lord speaks. Everything is timed from the turn, 0.85 seconds in,
// as its affinity's sound rises. Then the card can be turned over, and three
// that pair well with the Lord are dealt beside it (pairings.ts).
import { asset } from '../data/asset';
import { lords } from '../data/lords';
import { playAsUrl } from '../data/site';
import { affinityOf, bringToLife } from '../living/card';
import { lightCard, type CardLight } from '../living/cardLight';
import { $, icon } from './dom';
import { setUpPairings } from './pairings';
import { ASCENSION_LINES, cue, hush, isSilenced, onSound, setSound, voiceAscension } from './sound';

/** Where each Lord stands across their painting, in %. */
const FOCUS: Record<string, number> = {
  seris: 71, curasais: 42, maerion: 47,
  valthorian: 69, mirexa: 46, khaz: 40,
  seralyth: 69, lorian: 40, aelorian: 45,
  elowen: 74, fraela: 41, ragnar: 41,
  xalith: 70, drazhul: 71, vekk: 34,
};
/** Paintings wide enough to fill the screen; the others stand at its right. */
const WIDE = ['seris', 'valthorian', 'seralyth', 'elowen', 'xalith', 'drazhul'];
const INKS: Record<string, string> = { divinity: '#ffda79', corruption: '#ff4c3e', arcane: '#70dbff', primal: '#afe979', chaos: '#ea80ff' };

const TURNS_AT = 0.85;
const TURN_MS = 1570;
/** The card crossing from the gallery already turned, and turning over afterwards. */
const SETTLE_MS = 620;
const FLIP_MS = 640;
const SEEN_FROM = 'perspective(1100px) ';
const TAU = Math.PI * 2;
const clamp = (v: number) => Math.min(1, Math.max(0, v));

interface Options {
  reduced: () => boolean;
  face: (id: string, back: boolean) => string;
  onClose: () => void;
}

export function setUpAscension({ reduced, face, onClose }: Options) {
  const door = $<HTMLDialogElement>('#reveal');
  const scene = $('.ritual', door);
  const lean = $('.relic-lean', door);
  const card = $<HTMLButtonElement>('.relic', door);
  const orbit = $('.orbit', door);
  const soul = $('.soul', door);
  const canvas = $<HTMLCanvasElement>('#element', door);
  const ctx = canvas.getContext('2d')!;
  const mute = $<HTMLButtonElement>('.hear', door);
  const pairs = setUpPairings();

  let id = 'seris';
  let kind = 'divinity';
  let start = 0;
  let frame = 0;
  let alive = 0;
  let still = () => {};
  let light: CardLight | undefined;
  /** Whether the Ascended side is showing. */
  let back = true;
  /** When the card comes to rest, by performance.now(). */
  let restsAt = 0;
  let width = 0;
  let height = 0;
  /** The card's centre, and the ring's radius. */
  let cx = 0;
  let cy = 0;
  let ring = 0;
  let motes: { a: number; s: number; d: number }[] = [];

  const brush = document.createElement('canvas');
  brush.width = brush.height = 84;
  function inkBrush() {
    const g = brush.getContext('2d')!;
    const bloom = g.createRadialGradient(42, 42, 0, 42, 42, 42);
    const ink = INKS[kind];
    bloom.addColorStop(0, '#fffbe5');
    bloom.addColorStop(0.08, ink);
    bloom.addColorStop(0.35, ink + '61');
    bloom.addColorStop(1, ink + '00');
    g.clearRect(0, 0, 84, 84);
    g.fillStyle = bloom;
    g.fillRect(0, 0, 84, 84);
  }
  function measure() {
    const r = orbit.getBoundingClientRect();
    const host = scene.getBoundingClientRect();
    width = host.width;
    height = host.height;
    cx = r.left + r.width / 2 - host.left;
    cy = r.top + r.height / 2 - host.top;
    ring = r.width / 2;
    const scale = Math.min(window.devicePixelRatio || 1, 1.6);
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
  }
  function dot(x: number, y: number, r: number, a: number) {
    ctx.globalAlpha = clamp(a);
    ctx.drawImage(brush, x - r, y - r, r * 2, r * 2);
  }

  /** Primal: a branch that grows, forks and puts out leaves. */
  function branch(x: number, y: number, angle: number, length: number, k: number, p: number, seed: number) {
    if (!k || p <= 0) return;
    const l = length * clamp(p);
    const nx = x + Math.cos(angle) * l;
    const ny = y + Math.sin(angle) * l;
    const bend = length * 0.29 * Math.cos(seed * 12);
    ctx.lineWidth = 0.42 + k * 0.35;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo((x + nx) * 0.5 + bend, (y + ny) * 0.5 - bend, nx, ny);
    ctx.stroke();
    if (k < 4) {
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(angle + 0.6);
      ctx.scale(clamp(p), clamp(p));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(6, -7, 18, -2);
      ctx.quadraticCurveTo(7, 4, 0, 0);
      ctx.fill();
      ctx.restore();
    }
    branch(nx, ny, angle + Math.sin(seed * 12) * 0.52, length * 0.84, k - 1, p - 1, seed * 3.3);
    if (k % 2 === 0) branch(nx, ny, angle + (seed % 2 > 1 ? 0.87 : -0.87), length * 0.8, k - 1, p - 1, seed + 7.6);
  }

  /** Corruption: veins that draw the light in, then let it go. */
  function veins(t: number, veil: number, flight: number) {
    for (let j = 0; j < 19; j++) {
      const curl = t * 0.6 + j;
      const side = j % 2 ? 1 : -1;
      const x0 = cx + side * ring * (1.65 + Math.sin(j) * 0.7);
      const y0 = cy + Math.cos(j * 4.7) * ring * 1.35;
      const x1 = cx + ring * Math.cos(curl);
      const y1 = y0 + ring * Math.sin(curl) * 0.67;
      const x2 = cx + side * ring * 0.85;
      const y2 = cy - ring * 0.73 * Math.sin(j);
      ctx.globalAlpha = veil * 0.36 * (1 - flight * 0.82);
      ctx.lineWidth = j % 3 === 0 ? 1.8 : 0.72;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x1, y1, x2, y2, cx, cy);
      ctx.stroke();
      const u = 1 - ((t * 0.95 + j * 0.21) % 1);
      const v = 1 - u;
      const on = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * v * u * u * b + 3 * v * v * u * c + v * v * v * d;
      dot(on(x0, x1, x2, cx), on(y0, y1, y2, cy), 11, veil * (1 - flight * 0.73));
    }
  }

  function draw(now: number) {
    const t = (now - start) / 1000;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    if (!door.open || t > 4.7 || reduced() || document.hidden) return;
    frame = requestAnimationFrame(draw);
    ctx.globalCompositeOperation = 'lighter';
    const impact = clamp((t - TURNS_AT + 0.045) / 0.075) * Math.exp(-Math.max(0, t - TURNS_AT - 0.03) * 3.7);
    const veil = clamp(t * 6) * clamp((4.5 - t) / 1.95);
    const burst = Math.max(0, t - TURNS_AT + 0.012);
    const flight = 1 - Math.exp(-burst * 2.8);
    if (impact > 0.01) {
      dot(cx, cy, ring * 2.5, impact * 0.84);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.045);
      dot(0, 0, Math.max(width, ring * 5), impact * 0.97);
      ctx.restore();
    }
    const ink = INKS[kind];
    ctx.strokeStyle = ctx.fillStyle = ink;
    if (kind === 'primal' && burst) {
      ctx.globalAlpha = veil * 0.72;
      for (const d of [-1, 1])
        for (let j = 0; j < 4; j++)
          branch(cx + d * ring * 0.24, cy + 0.1 * ring, (d === 1 ? 0 : Math.PI) + d * (j - 2) * 0.52, ring * 0.31, 6, burst * 6.8, j + 4.4);
    }
    if (kind === 'corruption') veins(t, veil, flight);
    motes.forEach((p, i) => {
      const a = p.a + (kind === 'chaos' ? 0.18 : 0.04) * t;
      const r = ring * (burst ? 0.37 + flight * p.d + burst * 0.12 : 0.34 + (1 - clamp(t / TURNS_AT)) * (p.d + 0.8));
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      const x = cx + dx * r;
      const y = cy + dy * r - (kind === 'divinity' ? burst * ring * 0.16 : 0);
      const alpha = veil * (0.54 + 0.33 * Math.sin(p.s * 46 + t * 3.4));
      if (i % 5 === 0 && impact > 0.015) {
        ctx.globalAlpha = 0.45 * impact;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(x, y);
        ctx.lineTo(x + dy * p.s * 7, y - dx * p.s * 7);
        ctx.fill();
      }
      if (i % 6 !== 0 || t < TURNS_AT) {
        dot(x, y, p.s * 10 + 2, alpha);
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a + t * p.s * 0.76);
      ctx.globalAlpha = alpha * 0.9;
      ctx.scale(0.5 + p.s, 0.5 + p.s);
      ctx.beginPath();
      if (kind === 'arcane' || kind === 'chaos') {
        // Shards: ice, or broken reality.
        ctx.moveTo(-8, -3);
        ctx.lineTo(kind === 'arcane' ? 21 : 37, 0);
        ctx.lineTo(3, 4);
        ctx.lineTo(-8, kind === 'chaos' ? 8 : -3);
        ctx.lineWidth = 0.75;
        ctx.stroke();
        ctx.globalAlpha *= 0.33;
        ctx.fill();
      } else {
        // Feathers, embers and leaves.
        ctx.moveTo(-6, 0);
        ctx.quadraticCurveTo(2, -6, kind === 'divinity' ? 24 : 13, -3);
        ctx.quadraticCurveTo(5, 3, -6, 0);
        ctx.fill();
        if (kind === 'divinity') {
          ctx.beginPath();
          ctx.moveTo(-11, 1);
          ctx.lineTo(18, -2.4);
          ctx.strokeStyle = '#fff2bf';
          ctx.lineWidth = 0.6;
          ctx.stroke();
          ctx.strokeStyle = ink;
        }
      }
      ctx.restore();
    });
  }

  /** Stops the card's light and its painting. */
  function sleep() {
    clearTimeout(alive);
    still();
    still = () => {};
    light?.stop();
    light = undefined;
    lean.style.transform = '';
  }
  /** Lights the side that's showing, and wakes its painting if it's the Ascended one. */
  function wake() {
    const shown = (back ? card.lastElementChild : card.firstElementChild) as HTMLElement;
    if (back) still = bringToLife(shown, id);
    light = lightCard(shown, id, back, {
      onLean: (rx, ry) => (lean.style.transform = `perspective(1300px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`),
    });
    light.flare();
  }
  function rest() {
    cancelAnimationFrame(frame);
    sleep();
  }

  /** Names the side that's showing, with what the Lord says there. */
  function describe() {
    const { name, title, lore } = lords[id];
    const side = back ? 'Ascended' : 'Nexus Lord';
    $('#affLine').textContent = `${affinityOf(id).title} · ${side}`;
    $('#invocation').textContent = back ? `“${ASCENSION_LINES[id]}”` : lore.quote;
    card.setAttribute('aria-label', `${name}, ${title}, ${side}. Turn card over.`);
    card.classList.toggle('front', !back);
  }

  /** Turns the card over, once it has come to rest. */
  function flip() {
    if (performance.now() < restsAt) return;
    sleep();
    cue('flip');
    back = !back;
    describe();
    if (reduced()) return card.getAnimations().forEach((a) => a.cancel());
    const from = back ? 0 : 180;
    const turns = card.getAnimations();
    card.animate(
      [
        { transform: `${SEEN_FROM}rotateY(${from}deg) scale(1)` },
        { transform: `${SEEN_FROM}rotateY(${from + 90}deg) scale(1.06)` },
        { transform: `${SEEN_FROM}rotateY(${from + 180}deg) scale(1)` },
      ],
      { duration: FLIP_MS, easing: 'cubic-bezier(.4,.05,.3,1)', fill: 'forwards' },
    );
    turns.forEach((a) => a.cancel());
    restsAt = performance.now() + FLIP_MS;
    alive = window.setTimeout(wake, FLIP_MS * 0.6);
  }

  /**
   * Plays it, with the card rising from `from` (its place in the gallery) if it's given.
   * One that has Ascended already (`settled`) just crosses over, without the burst or the voice.
   */
  function begin(from?: DOMRect, settled = false) {
    rest();
    back = true;
    describe();
    scene.classList.remove('unfurl', 'settled');
    card.getAnimations().forEach((a) => a.cancel());
    card.innerHTML = face(id, false) + face(id, true);
    card.querySelectorAll('img').forEach((img) => (img.loading = 'eager'));
    void scene.offsetHeight;
    measure();
    inkBrush();
    restsAt = 0;
    if (!reduced()) {
      const r = card.getBoundingClientRect();
      const q = from ?? r;
      const x = q.left + q.width / 2 - r.left - r.width / 2;
      const y = q.top + q.height / 2 - r.top - r.height / 2;
      const p = SEEN_FROM;
      const place = `${p}translate(${x}px,${y}px) scale(${q.width / r.width})`;
      const turning = [
        { transform: place },
        { transform: `${p}translateY(0px) rotateY(-13deg) scale(1.015)`, offset: 0.3 },
        { transform: `${p}translateY(-3%) rotateY(0deg) scale(.955)`, offset: 0.41 },
        { transform: `${p}rotateY(90deg) scale(1.16)`, offset: 0.54 },
        { transform: `${p}rotateY(191deg) scale(1.09)`, offset: 0.72 },
        { transform: `${p}rotateY(180deg) scale(1)` },
      ];
      const crossing = [{ transform: `${place} rotateY(180deg)` }, { transform: `${p}translate(0px,0px) scale(1) rotateY(180deg)` }];
      card.animate(settled ? crossing : turning, {
        duration: settled ? SETTLE_MS : TURN_MS,
        easing: settled ? 'cubic-bezier(.3,.1,.2,1)' : 'linear',
        fill: 'forwards',
      });
      start = performance.now();
      restsAt = start + (settled ? SETTLE_MS : TURN_MS);
      motes = Array.from({ length: 200 }, (_, i) => ({ a: (i * TAU) / 200 + 0.014 * Math.random(), s: Math.random(), d: 0.22 + Math.random() * 1.66 }));
      if (!settled) frame = requestAnimationFrame(draw);
      // The painting wakes as its side comes round, the frame still bright from the burst.
      alive = window.setTimeout(wake, settled ? SETTLE_MS : TURNS_AT * 1000);
    }
    scene.classList.add('unfurl');
    scene.classList.toggle('settled', settled);
    if (!settled) voiceAscension(id, reduced());
  }

  onSound(() => {
    const on = !isSilenced();
    mute.setAttribute('aria-pressed', String(on));
    mute.innerHTML = `${icon(on ? 'audio-on' : 'audio-off')}<span>Sound ${on ? 'on' : 'off'}</span>`;
  });
  mute.onclick = () => {
    const on = isSilenced();
    setSound(on);
    if (on) voiceAscension(id, true);
  };
  scene.addEventListener('pointermove', (e) => {
    if (!light || e.pointerType === 'touch') return;
    const r = orbit.getBoundingClientRect();
    const half = r.width / 2;
    const x = 0.5 + (e.clientX - r.left - half) / (half * 1.9);
    const y = 0.5 + (e.clientY - r.top - half) / (half * 2.2);
    light.point(x > -0.5 && x < 1.5 && y > -0.4 && y < 1.4 ? { x, y } : null);
  });
  scene.addEventListener('pointerleave', () => light?.point(null));
  $('.exit', door).onclick = () => door.close();
  card.onclick = flip;
  $('#turnRelic').onclick = flip;
  $('.replay', door).onclick = () => begin();
  door.addEventListener('close', () => {
    rest();
    hush();
    card.replaceChildren();
    pairs.clear();
    document.body.classList.remove('locked');
    scene.classList.remove('unfurl', 'settled');
    onClose();
  });
  addEventListener('resize', () => door.open && measure(), { passive: true });

  return {
    isOpen: () => door.open,
    /** With the Lord's card already Ascended (`settled`), it opens without the ceremony. */
    open(lord: string, from?: DOMRect, settled = false) {
      id = lord;
      const a = affinityOf(id);
      kind = a.id;
      const { name, title } = lords[id];
      door.style.setProperty('--element', a.tint);
      soul.style.backgroundImage = `url("${asset('art', `${id}.webp`)}")`;
      soul.style.setProperty('--focus', `${FOCUS[id]}%`);
      soul.style.setProperty('--home', WIDE.includes(id) ? '100%' : '72%');
      $('.seal', door).innerHTML = icon(a.id);
      $('#awakenName').textContent = name;
      $('#awakenName').setAttribute('aria-label', `${name}, ${title}`);
      pairs.deal(id);
      const fight = $<HTMLAnchorElement>('#goFight');
      fight.href = playAsUrl(id);
      fight.textContent = `Play as ${name}`;
      document.body.classList.add('locked');
      door.showModal();
      door.scrollTop = 0;
      $('.exit', door).focus({ preventScroll: true });
      begin(from, settled);
    },
  };
}
