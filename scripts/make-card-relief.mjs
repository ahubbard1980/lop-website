// Makes public/assets/cards/relief-<affinity>[-ascended].webp, which the card
// inspector lights the frames by (src/living/cardLight.ts). Run it again after the
// cards' frames change: node scripts/make-card-relief.mjs
//
// An affinity's three Lords share one frame, on both sides of the card, so
// whatever is the same on all six faces is the frame. Red and green hold which
// way each part of it faces (128 is straight out of the card), worked out from
// its painted relief and its rounded edges. Blue is how much it is frame: 0 on
// the painting and the text boxes.
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';

const CARDS = fileURLToPath(new URL('../public/assets/cards/', import.meta.url));
const CAST = {
  divinity: ['seris', 'curasais', 'maerion'],
  corruption: ['valthorian', 'mirexa', 'khaz'],
  arcane: ['seralyth', 'lorian', 'aelorian'],
  primal: ['elowen', 'ragnar', 'fraela'],
  chaos: ['xalith', 'drazhul', 'vekk'],
};
/** Where an affinity's frame ends (left, top, right, bottom), if what's beyond it is as dark as the frame. */
const EDGE = { corruption: [67, 66, 754, 1052] };
const W = 822;
const H = 1122;
const N = W * H;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

function blur(src, sigma) {
  const r = Math.ceil(sigma * 3);
  const k = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
  const total = k.reduce((a, b) => a + b);
  const mid = new Float32Array(N);
  const out = new Float32Array(N);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += src[y * W + clamp(x + i, 0, W - 1)] * k[i + r];
      mid[y * W + x] = s / total;
    }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let s = 0;
      for (let i = -r; i <= r; i++) s += mid[clamp(y + i, 0, H - 1) * W + x] * k[i + r];
      out[y * W + x] = s / total;
    }
  return out;
}

/** The connected patches of `on`, biggest first. */
function patches(on) {
  const seen = new Uint8Array(N);
  const found = [];
  for (let s = 0; s < N; s++) {
    if (!on[s] || seen[s]) continue;
    const at = [s];
    seen[s] = 1;
    for (let i = 0; i < at.length; i++) {
      const p = at[i];
      const x = p % W;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const q = p + dy * W + dx;
          if (q < 0 || q >= N || x + dx < 0 || x + dx >= W || seen[q] || !on[q]) continue;
          seen[q] = 1;
          at.push(q);
        }
    }
    found.push(at);
  }
  return found.sort((a, b) => b.length - a.length);
}

/** How far each pixel of `on` is from its edge, up to `far`. */
function depth(on, far) {
  const d = new Float32Array(N);
  let inside = on.slice();
  for (let step = 1; step <= far; step++) {
    const next = new Uint8Array(N);
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const p = y * W + x;
        if (!inside[p]) continue;
        d[p] = step;
        // Alternating neighbourhoods keep the steps close to round.
        next[p] =
          inside[p - 1] & inside[p + 1] & inside[p - W] & inside[p + W] &
          (step % 2 ? 1 : inside[p - W - 1] & inside[p - W + 1] & inside[p + W - 1] & inside[p + W + 1]);
      }
    inside = next;
  }
  return d;
}

const read = (id) => sharp(`${CARDS}${id}.webp`).flatten({ background: '#000' }).removeAlpha().raw().toBuffer();

/** `face` drawn `w` by `h` of its size, its corner at x, y (all in pixels). */
function place(face, [x, y, w, h]) {
  const out = Buffer.alloc(N * 3);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const u = clamp(((i - x) * W) / w, 0, W - 1.01);
      const v = clamp(((j - y) * H) / h, 0, H - 1.01);
      const p = (v | 0) * W + (u | 0);
      const a = u % 1;
      const b = v % 1;
      for (let c = 0; c < 3; c++) {
        const at = (q) => face[q * 3 + c];
        out[(j * W + i) * 3 + c] = (at(p) * (1 - a) + at(p + 1) * a) * (1 - b) + (at(p + W) * (1 - a) + at(p + W + 1) * a) * b;
      }
    }
  return out;
}

const median = (faces) => {
  const out = Buffer.alloc(N * 3);
  for (let i = 0; i < N * 3; i++) out[i] = faces.map((f) => f[i]).sort((a, b) => a - b)[faces.length >> 1];
  return out;
};
const spreadAt = (faces, i) => {
  let most = 0;
  for (let c = 0; c < 3; c++) {
    const v = faces.map((f) => f[i * 3 + c]);
    most = Math.max(most, Math.max(...v) - Math.min(...v));
  }
  return most;
};

/** Where to place the `other` side's faces so their frame lies on this side's: the two differ by a few pixels. */
function line(own, other) {
  const a = median(own);
  const b = median(other);
  const spots = [];
  for (let y = 40; y < H - 40; y += 2)
    for (let x = 50; x < W - 50; x += 2) {
      const i = y * W + x;
      if (spreadAt(own, i) < 20 && a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2] > 60) spots.push([x, y, i]);
    }
  const miss = ([x, y, w, h]) => {
    let sum = 0;
    for (const [i, j, p] of spots) {
      const u = Math.round(((i - x) * W) / w);
      const v = Math.round(((j - y) * H) / h);
      const q = clamp(v, 0, H - 1) * W + clamp(u, 0, W - 1);
      sum += Math.min(60, Math.abs(a[p * 3] - b[q * 3]) + Math.abs(a[p * 3 + 1] - b[q * 3 + 1]));
    }
    return sum;
  };
  let best = [0, 0, W, H];
  let least = miss(best);
  for (let step = 8; step >= 0.25; ) {
    let better = false;
    for (const by of [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1], [1, 0, -1, 0], [0, 1, 0, -1], [1, 0, -2, 0], [0, 1, 0, -2]])
      for (const sign of [-step, step]) {
        const next = best.map((v, k) => v + by[k] * sign);
        const m = miss(next);
        if (m < least) [best, least, better] = [next, m, true];
      }
    if (!better) step /= 2;
  }
  return best;
}

for (const [affinity, cast] of Object.entries(CAST)) {
  const fronts = await Promise.all(cast.map(read));
  const backs = await Promise.all(cast.map((id) => read(`${id}-ascended`)));
  const [left, top, right, bottom] = EDGE[affinity] ?? [50, 40, W - 50, H - 40];
  for (const [side, own, other] of [['', fronts, backs], ['-ascended', backs, fronts]]) {
    const placing = line(own, other);
    const faces = [...own, ...other.map((f) => place(f, placing))];
    const same = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      const x = i % W;
      const y = (i / W) | 0;
      // The two sides' frames are drawn at slightly different sizes, so they may differ a little more.
      same[i] = x > left && x < right && y > top && y < bottom && spreadAt(own, i) < 30 && spreadAt(faces, i) < 62 ? 1 : 0;
    }
    const light = new Float32Array(N);
    const look = median(own);
    for (let i = 0; i < N; i++) light[i] = (look[i * 3] * 0.3 + look[i * 3 + 1] * 0.59 + look[i * 3 + 2] * 0.11) / 255;
    // The frame is one connected piece; a stray match in the paintings isn't part of it.
    const frame = new Uint8Array(N);
    for (const patch of patches(same).filter((p, i) => i === 0 || p.length > 1500)) for (const p of patch) frame[p] = 1;

    const round = blur(depth(frame, 9).map((d) => Math.sqrt(1 - (1 - d / 9) ** 2) * 4.2), 1.6);
    const fine = blur(light, 0.8);
    const broad = blur(light, 7);
    const soft = blur(Float32Array.from(frame), 0.9);
    const out = Buffer.alloc(N * 3, 0);
    const height = (p) => round[p] + (fine[p] - broad[p]) * 9;
    for (let p = 0; p < N; p++) {
      const x = p % W;
      const y = (p / W) | 0;
      const m = clamp(soft[p] * 1.25 - 0.2);
      out[p * 3] = out[p * 3 + 1] = 128;
      if (!m || !x || !y || x === W - 1 || y === H - 1) continue;
      const nx = (height(p - 1) - height(p + 1)) * 0.9;
      const ny = (height(p - W) - height(p + W)) * 0.9;
      const l = Math.hypot(nx, ny, 1);
      out[p * 3] = Math.round(128 + (nx / l) * 127);
      out[p * 3 + 1] = Math.round(128 + (ny / l) * 127);
      out[p * 3 + 2] = Math.round(m * 255);
    }
    const { size } = await sharp(out, { raw: { width: W, height: H, channels: 3 } })
      .webp({ quality: 88, smartSubsample: true, effort: 6 })
      .toFile(`${CARDS}relief-${affinity}${side}.webp`);
    console.log(affinity + side, Math.round(size / 1024) + ' KB', placing.map((v) => v.toFixed(1)).join(' '));
  }
}
