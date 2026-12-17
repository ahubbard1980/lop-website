// What's in the air of each painting: gold dust and a few loose feathers for
// Seris, embers for Valthorian, snow for Seralyth, fireflies and falling leaves
// for Elowen, splinters of broken worlds for Xalith.
interface Mote {
  x: number;
  y: number;
  /** 0 far off to 1 close by. */
  z: number;
  a: number;
  b: number;
}

const TAU = Math.PI * 2;
const { sin, cos, abs, min, max } = Math;
const wrap = (v: number, n: number) => ((v % n) + n) % n;

function soft(color: string, core: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const bloom = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  bloom.addColorStop(0, core);
  bloom.addColorStop(0.12, core);
  bloom.addColorStop(0.2, color + 'a8');
  bloom.addColorStop(0.5, color + '30');
  bloom.addColorStop(1, color + '00');
  g.fillStyle = bloom;
  g.fillRect(0, 0, 64, 64);
  return c;
}
const once = <T>(make: () => T) => {
  let made: T | undefined;
  return () => (made ??= make());
};
const gold = once(() => soft('#ffb84a', '#fff3cf'));
const ember = once(() => soft('#ff4a16', '#ffc98a'));
const snow = once(() => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const puff = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  puff.addColorStop(0, '#f4f7ff');
  puff.addColorStop(0.35, '#dfe7ffd0');
  puff.addColorStop(1, '#c4d2ff00');
  g.fillStyle = puff;
  g.fillRect(0, 0, 32, 32);
  return c;
});
const firefly = once(() => soft('#c9d838', '#fdffd0'));
const violet = once(() => soft('#b85cff', '#f2dcff'));
const teal = once(() => soft('#25c8dc', '#d8fdff'));

const LEAF = once(() => new Path2D('M-10 0Q-5 -6 2 -4.5Q8 -3 11 0Q7 4 1 4.6Q-6 5 -10 0Z'));
const LEAF_LIT = once(() => new Path2D('M-10 0Q-5 -6 2 -4.5Q8 -3 11 0Q0 -1 -10 0Z'));
const PLUME = once(() => new Path2D('M-13 3Q-9 -1 -3 -3.4Q6 -6 13 -4Q10 -1 5 .8L7 1.4Q0 4.4 -6 3.4L-13 3.6Z'));
const QUILL = once(() => new Path2D('M-18 4.6Q-4 2.6 12 -3.6'));
const SHARD = once(() => new Path2D('M-9 1L1 -5L10 -1L0 5Z'));
const FACET = once(() => new Path2D('M-9 1L1 -5L0 5Z'));

const all: Mote[] = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random(), z: Math.random(), a: Math.random(), b: Math.random() }));

/** Draws the air over a hero `w` by `h`, `t` seconds in. */
export function drawAir(g: CanvasRenderingContext2D, affinity: string, w: number, h: number, t: number) {
  g.setTransform(g.getTransform().a, 0, 0, g.getTransform().a, 0, 0);
  g.clearRect(0, 0, w, h);
  const unit = min(1.25, max(0.72, w / 1500));
  /** Fainter behind the title and copy, and at the edges. */
  const clear = (x: number, y: number) => {
    const copy = w > 740 ? (x < w * 0.48 && y < h * 0.78 ? 0.35 : 1) : y > h * 0.4 ? 0.35 : 1;
    return copy * max(0, min(1, y / 90, (h - y) / 70, x / 30, (w - x) / 30));
  };
  const glow = (brush: HTMLCanvasElement, x: number, y: number, r: number, a: number) => {
    const alpha = a * clear(x, y);
    if (alpha < 0.01) return;
    g.globalAlpha = min(1, alpha);
    g.drawImage(brush, x - r, y - r, r * 2, r * 2);
  };
  const few = (n: number) => all.slice(0, Math.round(n * min(1, 0.35 + w / 2200)));

  if (affinity === 'divinity') {
    g.globalCompositeOperation = 'lighter';
    for (const p of few(90)) {
      const x = wrap(p.x * w + t * (5 + p.z * 13) + sin(t * 0.4 + p.a * TAU) * 16, w);
      const y = wrap(p.y * h - t * (3 + p.z * 6) + sin(t * 0.6 + p.b * TAU) * 9, h);
      // Dust shows as it turns through the light.
      const lit = max(0, sin(t * (0.5 + p.b) + p.a * TAU)) ** 2;
      glow(gold(), x, y, (3 + p.z * p.z * 9) * unit, 0.12 + lit * 0.75);
    }
    g.globalCompositeOperation = 'source-over';
    for (const p of all.slice(90, 96)) {
      const cycle = 24 + p.a * 14;
      const u = wrap(t / cycle + p.b, 1);
      const x = (0.4 + p.x * 0.6) * w + sin(u * TAU * 2.4 + p.a * TAU) * 60 * unit + u * 120;
      const y = -30 + u * (h + 60);
      g.save();
      g.translate(x, y);
      g.rotate(sin(u * TAU * 2.4 + p.a * TAU + 0.9) * 0.75 + p.a);
      const s = (0.6 + p.z * 0.8) * unit;
      g.scale(s, s * (0.5 + 0.5 * abs(cos(u * TAU * 1.7 + p.b))));
      g.globalAlpha = 0.8 * clear(x, y);
      g.fillStyle = '#f7e3c4';
      g.fill(PLUME());
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 0.8;
      g.stroke(QUILL());
      g.restore();
    }
  } else if (affinity === 'corruption') {
    g.globalCompositeOperation = 'lighter';
    for (const p of few(105)) {
      const speed = 16 + p.z * 46;
      const climb = wrap(p.y * h - t * speed, h);
      const x = wrap(p.x * w + t * (10 + p.z * 24) + sin(t * (0.9 + p.a) + p.b * TAU) * (8 + p.z * 14), w);
      // Each flares and dies on its way up.
      const burn = (climb / h) ** 0.7 * (0.55 + 0.45 * sin(t * (5 + p.a * 6) + p.b * TAU));
      glow(ember(), x, climb, (2.4 + p.z * p.z * 8.5) * unit, burn);
    }
  } else if (affinity === 'arcane') {
    g.globalCompositeOperation = 'source-over';
    for (const p of few(150)) {
      const near = p.z ** 3;
      const x = wrap(p.x * w - t * (9 + p.z * 26) + sin(t * (0.5 + p.a * 0.6) + p.b * TAU) * (6 + p.z * 16), w);
      const y = wrap(p.y * h + t * (16 + p.z * 44), h);
      glow(snow(), x, y, (1.3 + p.z * 2 + near * 5.5) * unit, near > 0.7 ? 0.42 : 0.34 + p.z * 0.5);
    }
  } else if (affinity === 'primal') {
    g.globalCompositeOperation = 'lighter';
    for (const p of few(32)) {
      const x = wrap(p.x * w + sin(t * (0.23 + p.a * 0.2) + p.b * TAU) * 60 + sin(t * 0.71 + p.a * TAU) * 18, w);
      const y = wrap(p.y * h + cos(t * (0.19 + p.b * 0.2) + p.a * TAU) * 44 + sin(t * 0.53 + p.b * TAU) * 14, h);
      const lit = max(0, sin(t * (0.7 + p.a * 0.8) + p.b * TAU)) ** 3;
      glow(firefly(), x, y, (4 + p.z * 8) * unit, lit * 0.95);
    }
    g.globalCompositeOperation = 'source-over';
    const colours = [
      ['#8f9427', '#cfc848'],
      ['#b98a1f', '#f0c84c'],
      ['#5d7a2c', '#9db64a'],
    ];
    for (const p of all.slice(100, 107)) {
      const cycle = 15 + p.a * 13;
      const u = wrap(t / cycle + p.b, 1);
      const x = (0.02 + p.x * 0.62) * w + sin(u * TAU * 1.5 + p.a * TAU) * 38 * unit + u * 150 * unit;
      const y = -24 + u * (h + 48);
      const turn = t * (0.5 + p.a) + p.b * TAU;
      g.save();
      g.translate(x, y);
      g.rotate(sin(u * TAU * 1.5 + p.a * TAU + 1) * 0.9 + p.b * 3);
      const s = (0.5 + p.z * 0.75) * unit;
      g.scale(s, s * max(0.14, abs(cos(turn))));
      g.globalAlpha = 0.9 * clear(x, y);
      const [dark, lit] = colours[Math.floor(p.a * 3)];
      g.fillStyle = dark;
      g.fill(LEAF());
      g.fillStyle = lit;
      g.globalAlpha *= 0.5 + 0.5 * abs(cos(turn));
      g.fill(LEAF_LIT());
      g.restore();
    }
  } else {
    g.globalCompositeOperation = 'lighter';
    for (const p of few(74)) {
      const x = wrap(p.x * w + t * (6 + p.z * 16) + sin(t * 0.8 + p.a * TAU) * 18, w);
      const y = wrap(p.y * h - t * (8 + p.z * 20) + cos(t * 0.7 + p.b * TAU) * 12, h);
      glow(p.a > 0.6 ? teal() : violet(), x, y, (2.6 + p.z * p.z * 8) * unit, 0.25 + 0.6 * max(0, sin(t * (1 + p.b) + p.a * TAU)));
    }
    g.globalCompositeOperation = 'source-over';
    for (const p of all.slice(120, 134)) {
      const x = wrap(p.x * w + t * (3 + p.z * 7), w);
      const y = wrap(p.y * h - t * (2 + p.z * 5), h) + sin(t * 0.5 + p.a * TAU) * 8;
      const turn = t * (0.25 + p.a * 0.4) + p.b * TAU;
      g.save();
      g.translate(x, y);
      g.rotate(turn * 0.6);
      const s = (0.25 + p.z * 0.6) * unit;
      g.scale(s, s * (0.35 + 0.65 * abs(cos(turn))));
      g.globalAlpha = 0.75 * clear(x, y);
      g.fillStyle = '#6f54a8';
      g.fill(SHARD());
      // A facet catches the light as it comes round.
      g.fillStyle = '#e9c8ff';
      g.globalAlpha *= 0.25 + 0.75 * max(0, cos(turn * 1.3)) ** 4;
      g.fill(FACET());
      g.restore();
    }
  }
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
