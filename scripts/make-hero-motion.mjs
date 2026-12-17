// Draws the motion maps for the hero's five paintings: what moves in each, which
// way its brushstrokes run, what must hold still, and what gives off light.
// Run it again if a painting changes: node scripts/make-hero-motion.mjs [lord …]
//
// Three maps per painting, at half its size, in public/assets/art/motion/:
//   <lord>-flow   R, G: the way clouds, water, smoke and fire drift, as a vector
//                 whose length is how much; B: 0 for drifting cloud, 1 for fire,
//                 water and breath.
//   <lord>-sway   R: how far hair and cloth swing; G: how much like cloth, or Elowen's leaves;
//                 B: how much like curling roots, or flags.
//   <lord>-light  R, G, B: three groups of things that glow. Their pulses are set
//                 in src/living/heroScenes.ts.
//   and <lord>-still: grey, white where nothing may move or be pulled from.
// A painting whose hair, cloth or leaves lie over things that don't move has two more, at full size:
//   <lord>-matte  white where that hair, cloth or leaf is; <lord>-behind is the painting without it.
// Shapes are in % of the painting, read off it with a grid.
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const ART = 'public/assets/art/';
const OUT = ART + 'motion/';
const W = 940;
const H = 418;
const N = W * H;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const make = (f) => Float32Array.from({ length: N }, (_, i) => f(((i % W) + 0.5) / W * 100, (Math.floor(i / W) + 0.5) / H * 100, i));
const times = (...maps) => make((x, y, i) => maps.reduce((v, m) => v * (typeof m === 'number' ? m : m[i]), 1));
const max = (...maps) => make((x, y, i) => Math.max(...maps.map((m) => m[i])));
const not = (m) => m.map((v) => 1 - v);

async function raster(svg, soft = 0) {
  let image = sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100"/>${svg}</svg>`)).greyscale();
  if (soft) image = image.blur(soft);
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true });
  return Float32Array.from({ length: N }, (_, i) => data[i * info.channels] / 255);
}
/** A filled shape, its edge softened over about `soft` pixels. */
const area = (points, soft = 4) => raster(`<polygon points="${points}" fill="#fff"/>`, soft);
const areas = (list, soft = 4) => raster(list.map((p) => `<polygon points="${p}" fill="#fff"/>`).join(''), soft);
const ovals = (list, soft = 4) => raster(list.map(([x, y, rx, ry = rx * 2.25]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff"/>`).join(''), soft);
/** Softens a map. Three box blurs, which together make a bell curve about `soft` pixels wide. */
function blur(map, soft) {
  const r = Math.max(1, Math.round(Math.sqrt(soft * soft + 1 / 4)));
  const pass = (from, along, across, step, skip) => {
    const to = new Float32Array(N);
    for (let j = 0; j < across; j++) {
      const at = (k) => from[j * skip + clamp(k, 0, along - 1) * step];
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += at(k);
      for (let k = 0; k < along; k++) {
        to[j * skip + k * step] = sum / (2 * r + 1);
        sum += at(k + r + 1) - at(k - r);
      }
    }
    return to;
  };
  let m = map;
  for (let n = 0; n < 3; n++) m = pass(pass(m, W, H, 1, W), H, W, W, 1);
  return m;
}
/** How far each spot is from a line through `points`, in % of the painting's width. */
function from(points) {
  const p = points.split(' ').map((s) => s.split(',').map(Number)).map(([x, y]) => [x, y * (H / W)]);
  return make((x, yy) => {
    const y = yy * (H / W);
    let best = 1e9;
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i];
      const dx = p[i + 1][0] - ax;
      const dy = p[i + 1][1] - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
      best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    }
    return best;
  });
}
/** Grows from nothing at the root to full `reach` % away, as a strand swings more toward its tip. */
const loose = (root, reach) => from(root).map((d) => smooth(0, reach, d) ** 1.15);
/** The way along a path, for whatever spot is nearest each part of it. */
function along(points) {
  const p = points.split(' ').map((s) => s.split(',').map(Number)).map(([x, y]) => [x, y * (H / W)]);
  return (x, yy) => {
    const y = yy * (H / W);
    let best = 1e9;
    let way = [0, 0];
    for (let i = 0; i + 1 < p.length; i++) {
      const [ax, ay] = p[i];
      const dx = p[i + 1][0] - ax;
      const dy = p[i + 1][1] - ay;
      const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy));
      const d = Math.hypot(x - ax - dx * t, y - ay - dy * t);
      if (d < best) {
        best = d;
        const l = Math.hypot(dx, dy);
        way = [dx / l, dy / l];
      }
    }
    return way;
  };
}

async function open(lord) {
  const rgb = await sharp(`${ART}${lord}.webp`).resize(W, H, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  /** A map from each spot's colour: r, g, b, luma and saturation, all 0 to 1. */
  const colour = (f) =>
    make((x, y, i) => {
      const r = rgb[i * 3] / 255;
      const g = rgb[i * 3 + 1] / 255;
      const b = rgb[i * 3 + 2] / 255;
      const hi = Math.max(r, g, b);
      return clamp(f({ r, g, b, l: r * 0.3 + g * 0.59 + b * 0.11, s: hi ? (hi - Math.min(r, g, b)) / hi : 0 }));
    });

  // The brushstrokes' own direction everywhere, from how the painting changes around each spot.
  const luma = await blur(colour((c) => c.l), 1.1);
  const at = (x, y) => luma[clamp(y, 0, H - 1) * W + clamp(x, 0, W - 1)];
  const [xx, yy, xy] = [0, 1, 2].map(() => new Float32Array(N));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const gx = at(x + 1, y) - at(x - 1, y);
      const gy = at(x, y + 1) - at(x, y - 1);
      const i = y * W + x;
      xx[i] = gx * gx * 8;
      yy[i] = gy * gy * 8;
      xy[i] = gx * gy * 4 + 0.5;
    }
  const strokes = async (soft = 7) => {
    const [a, b, c] = await Promise.all([blur(xx, soft), blur(yy, soft), blur(xy, soft)]);
    return (i) => {
      const cross = (c[i] - 0.5) * 2;
      const angle = Math.atan2(2 * cross, a[i] - b[i]) / 2 + Math.PI / 2;
      const sure = Math.hypot(a[i] - b[i], 2 * cross) / (a[i] + b[i] + 1e-5);
      return [Math.cos(angle), Math.sin(angle), sure];
    };
  };
  /** Follows the strokes, whichever way along them is nearer `way(x, y)`, over `amount`. */
  const drift = async (way, amount, { soft = 7, trust = 0.8 } = {}) => {
    const stroke = await strokes(soft);
    const vx = new Float32Array(N);
    const vy = new Float32Array(N);
    const want = typeof way === 'function' ? way : () => way;
    for (let i = 0; i < N; i++) {
      const [wx, wy] = want(((i % W) + 0.5) / W * 100, (Math.floor(i / W) + 0.5) / H * 100);
      const [sx, sy, sure] = stroke(i);
      const same = sx * wx + sy * wy;
      const k = clamp(sure * 1.6) * trust * smooth(0.05, 0.45, Math.abs(same));
      vx[i] = (wx * (1 - k) + sx * Math.sign(same) * k) * 0.5 + 0.5;
      vy[i] = (wy * (1 - k) + sy * Math.sign(same) * k) * 0.5 + 0.5;
    }
    const [bx, by] = await Promise.all([blur(vx, 3.5), blur(vy, 3.5)]);
    return { x: bx.map((v, i) => (v * 2 - 1) * amount[i]), y: by.map((v, i) => (v * 2 - 1) * amount[i]) };
  };
  return { colour, drift };
}

/**
 * Only what's painted in the cloth's or the hair's own colour, with just
 * enough round it to swing into: not the tower a flag flies from, nor the
 * feathers behind the hair.
 */
const painted = async (map, reach, soft) => blur((await blur(map, reach)).map((v) => smooth(0.06, 0.3, v)), soft);

/** Flags on poles: each swings more toward its free end. */
const flags = async (list, cloth) => {
  let all = make(() => 0);
  for (const [x, y, w, h] of list) {
    const shape = await area(`${x},${y - h * 0.3} ${x + w},${y - h * 0.6} ${x + w * 1.12},${y + h * 0.8} ${x},${y + h}`, 1.6);
    all = max(all, times(shape, make((px) => smooth(x, x + w * 0.9, px))));
  }
  return times(all, await painted(cloth, 1.2, 1));
};

/**
 * Cuts what swings out of a painting. `keys` are [area, test of a colour, how sure it must be]; the test also
 * gets how much lighter each spot is than its surroundings. Behind it, the painting is carried in from the edges.
 */
async function cut(lord, keys, never) {
  const [w, h] = [1881, 836];
  const open = () => sharp(`${ART}${lord}.webp`).removeAlpha();
  const rgb = await open().raw().toBuffer();
  const around = await open().blur(9).raw().toBuffer();
  const shape = async (points, soft) => {
    const list = [].concat(points).map((p) => `<polygon points="${p}" fill="#fff"/>`).join('');
    const { data, info } = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100"/>${list}</svg>`)).greyscale().blur(soft).raw().toBuffer({ resolveWithObject: true });
    return (i) => data[i * info.channels] / 255;
  };
  const grey = (map) => ({ raw: { width: w, height: h, channels: 1 }, map: Buffer.from(Uint8Array.from(map, (v) => Math.round(clamp(v) * 255))) });
  const soften = async (map, s) => Float32Array.from(await sharp(grey(map).map, { raw: grey(map).raw }).blur(s).extractChannel(0).raw().toBuffer(), (v) => v / 255);
  const matte = new Float32Array(w * h);
  for (const [points, test, edge = 4] of keys) {
    const inside = await shape(points, edge);
    const own = new Float32Array(w * h);
    for (let i = 0; i < own.length; i++) {
      const a = inside(i);
      if (a < 0.01) continue;
      const [r, g, b] = [rgb[i * 3] / 255, rgb[i * 3 + 1] / 255, rgb[i * 3 + 2] / 255];
      const hi = Math.max(r, g, b);
      const l = r * 0.3 + g * 0.59 + b * 0.11;
      const near = (around[i * 3] * 0.3 + around[i * 3 + 1] * 0.59 + around[i * 3 + 2] * 0.11) / 255;
      own[i] = clamp(test({ r, g, b, l, s: hi ? (hi - Math.min(r, g, b)) / hi : 0, up: l - near })) * a;
    }
    // Lone specks aren't hair; gaps inside a lock are.
    const broad = await soften(own, 3.2);
    const fine = await soften(own, 0.6);
    for (let i = 0; i < own.length; i++) matte[i] = Math.max(matte[i], Math.max(smooth(0.25, 0.75, fine[i]) * smooth(0.12, 0.32, broad[i]), smooth(0.62, 0.85, broad[i])) * smooth(0.02, 0.5, inside(i)));
  }
  if (never) {
    const keep = await shape(never, 1);
    for (let i = 0; i < matte.length; i++) matte[i] *= 1 - keep(i);
  }
  // Behind it: the nearest painting that isn't it, smoothed less and less toward the edge.
  const wide = await soften(matte, 1.5);
  let level = { w, h, c: new Float32Array(w * h * 3), a: new Float32Array(w * h) };
  for (let i = 0; i < w * h; i++) {
    const a = 1 - smooth(0.02, 0.2, Math.max(wide[i], matte[i]));
    level.a[i] = a;
    for (let c = 0; c < 3; c++) level.c[i * 3 + c] = rgb[i * 3 + c] * a;
  }
  const levels = [level];
  while (Math.max(level.w, level.h) > 2) {
    const next = { w: Math.ceil(level.w / 2), h: Math.ceil(level.h / 2) };
    next.c = new Float32Array(next.w * next.h * 3);
    next.a = new Float32Array(next.w * next.h);
    for (let y = 0; y < level.h; y++)
      for (let x = 0; x < level.w; x++) {
        const [i, j] = [y * level.w + x, (y >> 1) * next.w + (x >> 1)];
        next.a[j] += level.a[i];
        for (let c = 0; c < 3; c++) next.c[j * 3 + c] += level.c[i * 3 + c];
      }
    for (let j = 0; j < next.a.length; j++) {
      const k = next.a[j] > 1 ? 1 / next.a[j] : 1;
      next.a[j] *= k;
      for (let c = 0; c < 3; c++) next.c[j * 3 + c] *= k;
    }
    levels.push((level = next));
  }
  for (let n = levels.length - 2; n >= 0; n--) {
    const [p, q] = [levels[n], levels[n + 1]];
    for (let y = 0; y < p.h; y++)
      for (let x = 0; x < p.w; x++) {
        const i = y * p.w + x;
        const miss = 1 - p.a[i];
        if (miss <= 0) continue;
        const u = clamp((x - 0.5) / 2, 0, q.w - 1);
        const v = clamp((y - 0.5) / 2, 0, q.h - 1);
        const [x0, y0] = [Math.floor(u), Math.floor(v)];
        const [x1, y1] = [Math.min(q.w - 1, x0 + 1), Math.min(q.h - 1, y0 + 1)];
        for (let c = 0; c < 3; c++) {
          const s = (X, Y) => q.c[(Y * q.w + X) * 3 + c];
          const top = s(x0, y0) * (1 - u + x0) + s(x1, y0) * (u - x0);
          const low = s(x0, y1) * (1 - u + x0) + s(x1, y1) * (u - x0);
          p.c[i * 3 + c] += miss * (top * (1 - v + y0) + low * (v - y0));
        }
        p.a[i] = 1;
      }
  }
  const out = Buffer.from(Uint8Array.from(levels[0].c, (v) => Math.round(clamp(v, 0, 255))));
  const a = await sharp(grey(matte).map, { raw: grey(matte).raw }).webp({ quality: 86 }).toFile(`${OUT}${lord}-matte.webp`);
  const b = await sharp(out, { raw: { width: w, height: h, channels: 3 } }).webp({ quality: 90, smartSubsample: true }).toFile(`${OUT}${lord}-behind.webp`);
  console.log(lord, 'layer', Math.round(a.size / 1024) + ' + ' + Math.round(b.size / 1024) + ' KB');
}

const none = make(() => 0);
const still = { x: none, y: none };
const PAINTINGS = {
  async seris({ colour, drift }) {
    const rigid = await areas(
      [
        // Face, neck and armour; the shield; the sword.
        '67,11.6 69.4,10.4 71,14 72.8,18 74.2,20 75.4,21 75.2,25 76,30 77,35 79.5,36 80.6,38 80.2,42 82.6,41 84.5,46 86.5,51 88,52.4 91,51 95,50.4 100,53.5 100,100 59,100 58,90 56,54 56.2,50 58,42 61,36 65,33 69.2,34.8 68.2,31 67,28 66.4,22 66.6,17 66.8,14',
        '20.8,78.3 26,78.2 36,82 46,87 58.5,89.6 62,100 55,98.6 45,95.4 33,88.3 25,83.2',
      ],
      0.7,
    );
    const hair = max(
      times(await area('66.5,12 67.5,7 70,3 74,3 77,5 80,7.5 83,10 88,7 92,7 95,12 94,16 97,17 100,23 100,32 99.4,40 98.5,48 95,48 93.5,51 90,51 87,47 82,43 79.5,38 76,32 75,25 74.5,20 72.5,17 70,12', 5), loose('67,10 70,10 73,16 75.5,21 76.5,30 80,39', 21)),
    );
    const cape = times(await area('3,100 10,93 15,83.5 19,82 23,86 25.3,85.5 27.5,76 33,70 40,70 44,65 48,60 54,61.5 58.5,60 60,70 59,80 59,100', 6), loose('59,60 60,100', 38));
    const poles = [[3.6, 59.5, 10, 6], [40.1, 49.2, 1.1, 1.6], [42.5, 48.2, 1.3, 1.6], [48, 48.6, 1.5, 1.7], [50, 50.1, 1.2, 1.6], [51.8, 53.3, 0.9, 1.5], [53, 55, 1.2, 1.6], [22.8, 67.6, 1.1, 1.6], [25.8, 65, 0.9, 1.4], [26.5, 67.8, 0.9, 1.4], [4.2, 69.5, 1.8, 2.6], [0.9, 65, 2, 3.5], [7.5, 74, 1.8, 3], [15.6, 76, 1.5, 2.4], [9.7, 77.8, 1.2, 2], [17.2, 78.3, 0.9, 1.8], [18.8, 78.8, 0.9, 1.8]];
    const waving = await flags(poles, colour(({ r, g }) => smooth(0.24, 0.4, r - g)));
    const bright = colour(({ r, g, l }) => smooth(0.52, 0.86, l) * (r > g * 0.9 ? 1 : 0.4));
    // Cloud passes behind the wing, well clear of its feathers: what's near them would drag them along.
    const wing = not(await area('36,2 37,-9 55,-9 60,12 63.4,22 64,34 57,53 50,49 46,42 43.6,32 39,26 38.2,20 36.4,12 35.6,6', 6));
    const sky = times(await area('-5,-9 36,-9 37.2,8 39.5,17 42,25 44,30 46.4,33 45,36 43.4,42 40,47 33,49 22,50 12,49 7,46 -5,47', 7), wing);
    const haze = times(await area('8,55 22,58 36,58.5 48,60 55,61 44,66 30,71 20,72 8,70', 6), not(await areas(['20.5,60 28,60 30,74 19,74', '29.5,58.5 34,55 41,60 48,62.5 41,65.5 33,63'], 3)), await blur(colour(({ r, b, l }) => smooth(0.26, 0.42, l) * (b > r * 0.8 ? 1 : 0.2)), 4), 0.55);
    const halo = times(await area('52,-9 75,-9 70,1.5 66.5,6 65,11 63.2,17 62.6,24 59,15 54.5,7.5', 5), not(await area('40,-9 53,-9 54.6,3 58.4,10.5 62.4,17.6 64.4,26 60,30 48,20', 5)));
    const around = ([cx, cy], s) => (x, y) => {
      const dx = x - cx;
      const dy = (y - cy) * (H / W);
      const l = Math.hypot(dx, dy) || 1;
      return [(-dy / l) * s, (dx / l) * s];
    };
    const clouds = await drift([0.97, -0.12], max(sky, haze));
    const swirl = await drift(around([60.3, 10.6], 1), times(halo, loose('60.2,10.6 60.4,10.6', 4), 0.55), { trust: 0.5 });
    return {
      over: [
        ['67,9 67.5,4 70,0 74,0 77,2 80,5 83,8 88,4 92,4 96,10 95,15 98,16 101,23 101,32 100,41 99.4,50 95,52 88,53 82,46 79.5,40 76,33 75,26 74.5,20 72.5,17 70,12', ({ r, b }) => smooth(0.4, 0.56, (r - b) / (r + 0.001)) * smooth(0.06, 0.14, r), 3],
        ['0,101 8,93 14,83 19,80 27,83 27,74 33,68 40,68 44,63 48,58 54,59 60,58 61,101', ({ r, g, b }) => smooth(0.36, 0.52, (r - Math.max(g, b)) / (r + 0.001)) * smooth(0.05, 0.12, r), 5],
        [poles.map(([x, y, w, h]) => `${x},${y - h * 0.4} ${x + w},${y - h * 0.7} ${x + w * 1.15},${y + h} ${x},${y + h * 1.1}`), ({ r, g }) => smooth(0.14, 0.24, r - g), 1],
      ],
      rigid,
      flow: { x: clouds.x.map((v, i) => v + swirl.x[i]), y: clouds.y.map((v, i) => v + swirl.y[i]) },
      quick: none,
      sway: max(hair, cape, waving),
      cloth: cape,
      curl: await blur(waving.map((v) => (v > 0.02 ? 1 : 0)), 1.5),
      light: [
        max(times(await ovals([[60.3, 10.6, 1.9]], 9), 1), times(make((x, y) => Math.exp(-(((x - 60.3) / 7) ** 2) - ((y - 10.6) / 15) ** 2)), 0.5, not(await areas(['66,4 72,-5 100,-5 100,60 60,60 64,20'], 4)))),
        times(rigid, bright, max(await area('20,77 30,77 59,89 62,100 50,99 25,85', 2), times(await area('55,33 100,33 100,100 55,100', 3), 0.55))),
        max(times(await area('8,71 20,73 21,83 8,84', 3), colour(({ r, b, l }) => smooth(0.3, 0.6, l) * (r > b * 1.35 ? 1 : 0))), times(await area('37,41 45,38 48,38 53,50 53,57 37,58', 3), colour(({ r, b, l }) => smooth(0.5, 0.8, l) * (r > b * 1.15 ? 1 : 0)), 0.6)),
      ],
    };
  },

  async valthorian({ colour, drift }) {
    const rigid = await areas(
      [
        // Face and armour with its horns, then the sword.
        '55.2,45 57.9,35.2 57.4,42 59,47.5 60.2,53 61.5,49 60.4,45 61.9,39.3 61.7,45 63.2,48 65,46 66.4,43.5 67.5,40 65.5,38.6 64.6,37 64.6,34 64,31 63.1,30 63.8,26 63.6,22 64.4,18.5 65.4,16.4 66.6,15.6 67.6,17 68.8,20.5 69.8,23.5 71.4,27 71,31 73.5,33 79,34.5 82,30 86,28.4 85.4,33.8 88,30 88.7,26 87.9,25.4 89.5,23 90,18 88.2,9.4 90.6,12.5 92.1,20 92.3,24 91.1,27 91.6,31.5 90.5,36.5 95,33.5 99.4,32.6 96.5,37 94.6,41 94.2,45 90.5,49 88.6,55 86,62 84,69 86,74 92,74 94,66 94,61 97,62 98,68 100,66 100,78 55,82 56,74 55.2,71 57,62 58.8,55 56,50',
        '3.4,94.6 15,90.4 35,85 60,79.8 70,77.4 74,75 75,69.5 78,69.5 79.3,79.5 98,75.5 98.5,87 80,89 79,95.5 77,99.4 75.5,91.5 62,91.4 40,93.8 15,96',
      ],
      0.7,
    );
    const hair = max(
      times(await area('64,17 66,10 64,5 70,0 80,1 85,0 90,-2 95,1 100,4 103,12 103,36 96,39 92,33 88,33 80,36 73,35 70,24 68,18', 6), loose('64,18 67,15.5 70,23 72,32', 24)),
      times(await area('66,15 64,19 62.6,29 63.6,40 65.4,47 63,47 61.6,37 59.2,28 59,14 61,6 66,2.5 69,6', 4), loose('64.5,16 65,19', 7), 0.55),
    );
    const cape = max(
      times(await area('17,88 27,81.5 32,75 38,72 43,72 44.5,65.5 48,60 52,57 58.5,56 58,66 56,74 57,82 40,88 20,91', 6), loose('58,56 57,84', 34)),
      times(await area('100,39 103,39 103,62 97,58 92,60 88,65 86,66 88.4,55 90.5,49 95,44', 4), loose('86,66 89,55 91,49', 12), 0.6),
      times(await area('22,97 45,94.5 75,92.5 78,100 100,88 103,88 103,104 20,104', 6), 0.45),
    );
    const waving = await flags([[21.6, 61, 4.5, 4], [26.4, 61, 2.2, 1.8], [26.4, 63.5, 2, 1.8], [24.9, 63.6, 1.5, 1.8], [23.4, 65.6, 1.5, 1.8], [28.9, 58, 2.3, 2], [28.9, 61, 2.6, 1.8], [30.7, 60, 3.4, 2.6], [34, 55.6, 6, 4], [35.3, 63.5, 3.6, 2.6], [29.7, 70.5, 5.5, 3.4], [41.2, 51.2, 1.4, 1.8], [47.5, 51.4, 1.8, 2], [49.8, 52, 2.2, 2], [52.6, 51.2, 2, 1.8], [41.5, 63, 3.2, 2.4], [49.4, 33, 4, 3.4], [44.8, 58.6, 2.4, 2]], colour(({ r, g }) => smooth(0.13, 0.25, r - g)));
    const ember = colour(({ r, g, b }) => smooth(0.45, 0.8, r) * smooth(0.25, 0.5, r - b) * smooth(0.18, 0.4, r - g));
    const sun = await ovals([[41, 47, 4.2]], 4);
    const sky = times(await area('-5,-9 61,-9 59,10 58.6,28 57,33 53.6,32 51,27 47.8,27 46,36 44,42 40,49 36,53 28,54 20,58 12,55 6,48 -5,51', 8), not(sun));
    const smoke = times(await area('2,70.5 6,67 11,68.5 14.4,71 14,76 10,76.5 6,75 2,75', 4), await blur(colour(({ l }) => smooth(0.16, 0.34, l)), 4), 0.6);
    const runes = times(await area('42.5,86 70.5,80 70.5,86 43,91.5', 1), colour(({ r, g, l }) => smooth(0.5, 0.72, l) * (r > 0.75 && g > 0.42 ? 1 : 0)));
    return {
      rigid,
      flow: await drift([0.95, -0.3], max(sky, smoke)),
      quick: none,
      sway: max(hair, cape, waving),
      cloth: await blur(cape.map((v) => (v > 0.01 ? 1 : 0)), 3),
      curl: await blur(waving.map((v) => (v > 0.02 ? 1 : 0)), 1.5),
      light: [
        times(await area('54,33 94,33 94,50 86,62 76,79 56,80 56,60', 3), rigid, ember),
        max(runes, times(await blur(runes, 5), 0.9), times(await area('3,94.6 35,86 75,76 76,92 40,94 15,96', 1), ember, 0.42)),
        max(await ovals([[65.75, 23.9, 0.36, 0.8]], 1.6), times(sun, colour(({ r, b }) => smooth(0.3, 0.6, r - b)), 0.5), times(sky, ember, 0.3)),
      ],
    };
  },

  async seralyth({ colour, drift }) {
    const rigid = await areas(
      [
        // The dragon, the moon, and the land.
        '59.2,41 61,37.6 62.6,34 64,28 65.5,23 67,15 69.5,12 72,5 80,-5 100,-5 100,100 62,100 64,78 68,64 72,55 77,48 77,41 74,38 70,41 67,46.4 64.6,51.6 62,52.8 61.8,50.6 64.8,48.8 66.6,44 66.6,40.6 63,42.8 60,45.4 59.1,43.6',
        '58,20 59.5,10 64,3 69,1.6 72,4 66,20 64,30 62.5,36 59.5,30',
        '-5,66 10,62 20,66 28,64 35,59.5 42,65 49,66 49.5,61 52,58 54.4,61 55,66 63,58 69,63 64,80 64,104 45,104 40,84 45,77 38,78 33,86 40,96 40,104 -5,104',
      ],
      0.7,
    );
    const green = colour(({ r, g }) => smooth(0.03, 0.2, g - r * 0.95));
    const aurora = times(await blur(times(await areas(['40,-5 65,-5 60,8 56,18 53,24 57,32 61,40 57,38 51,31 49,25 43,22 41,15', '84,-5 103,-5 103,6 94,12 88,14 80,14'], 4), green), 5), 1.7).map((v) => Math.min(1, v));
    const path = '66.6,43 63,46 58,49 54,50.5 50,54 46,55.5 43,54 41,50 40.6,46 42,42 45,39.5 48,40 49.4,43 48.4,46 46.6,46.6 45.8,45 46.8,44.4';
    const breath = times(await area('38,38 44,35.5 49,36.5 51,42 54,46.5 60,46.5 65.6,40.5 67,42 66.4,46 60,51 53,55.5 48,58.5 42,57 38.4,50', 3), await blur(colour(({ l }) => smooth(0.2, 0.42, l)), 2.4));
    const sky = await area('-5,-9 34,-9 39,10 41,23 48,27 54,35 48,34 41,35 36,42 35,50 36,56 33,57 27,59 22,59.5 17,57.5 13,55 9,52 6,48.5 3,46 -5,44.5', 8);
    const points = [[40.05, 7.4, 1.6], [56.9, 11.6, 1.1], [55.6, 20.7, 1.2], [44.3, 33.6, 1.2], [50.6, 38.3, 1], [51.5, 43.5, 0.7], [37.4, 49.4, 1], [40.7, 56.9, 0.8], [57.2, 54, 0.5], [97.3, 10, 1.2], [89.7, 24, 0.9]];
    const stars = times(await ovals(points, 2), colour(({ l }) => smooth(0.28, 0.6, l)));
    const space = blur(await ovals(points.map(([x, y, r]) => [x, y, r * 1.2]), 1), 7).map((v) => smooth(0.02, 0.3, v));
    const clouds = await drift([-0.95, 0.1], times(sky, not(breath), not(space), 0.9));
    const exhale = await drift(along(path), breath, { trust: 0.35, soft: 4 });
    const water = times(await area('32,86 37,79 42,76 45,77 41,82 36,87 40,92 45,97 46,102 40,102 34,92', 2), colour(({ r, b }) => smooth(0.02, 0.25, r - b * 0.85)));
    const run = await drift(along('44,76 38,80 34,86 38,91 45,100'), times(await blur(water, 2), 0.35), { trust: 0.2 });
    const windows = times(await area('44,62 58,62 58,78 44,78', 1), colour(({ r, b, l }) => smooth(0.3, 0.6, r - b) * smooth(0.3, 0.55, l)));
    return {
      rigid: times(rigid, not(await blur(water.map((v) => (v > 0.1 ? 1 : 0)), 2))),
      flow: { x: clouds.x.map((v, i) => v + exhale.x[i] + run.x[i]), y: clouds.y.map((v, i) => v + exhale.y[i] + run.y[i]) },
      quick: await blur(max(breath, water).map((v) => (v > 0.04 ? 1 : 0)), 1),
      sway: times(aurora, 0.8),
      cloth: none,
      curl: await blur(aurora.map((v) => (v > 0.01 ? 1 : 0)), 3),
      light: [
        aurora,
        max(times(breath, colour(({ l }) => smooth(0.3, 0.75, l))), times(await ovals([[66, 43.6, 1.2, 2.6]], 5), 0.9), await ovals([[64.6, 35.2, 0.5, 1.1]], 2)),
        max(windows, times(await blur(windows, 4), 0.8), stars, times(water, colour(({ l }) => smooth(0.35, 0.7, l)), 0.9)),
      ],
    };
  },

  async elowen({ colour, drift }) {
    const rigid = await areas(
      [
        // Face, neck and shoulders, then the raised arm.
        '73.2,21.5 76,20.2 78.6,21 80.4,27 81.6,31 82.4,35.6 82,42 83.6,49 86,57 90,60.5 92,63 90,70 80,62 76,58 79,55.6 79,50 78,46.2 75,46 73.8,44 73.2,38 72.1,34.4 73,32.6 72.4,29',
        '47.3,43.6 47.9,40.4 49,43 50.3,48 49.9,39.8 51,41 51.5,47 52.4,48.6 52.2,42.6 53.1,43.2 53.4,48.6 54,46.4 56,49.4 57.5,51.6 59.3,55 59.6,59 61,70 62.7,79 61.4,94 58.8,88 57.8,75 56.9,64 54,59.4 51.5,56.4 48.5,50.6',
      ],
      0.8,
    );
    const roots = max(
      times(await area('72.6,17 69,17 62.5,15.5 61.4,24 61,36 61.2,44 61.2,54 64,59 69,56 73,50 73.4,44 72.4,36 72,30 73.4,22', 11), loose('73,19 72.6,33 74,46 72,57', 9.5)),
      times(await area('67.4,16 67.4,7 71,1 78,-5 84,-5 77,5 72,8 71,12 73.5,17 70,19', 9), loose('73.4,17 72,19', 8), 0.65),
      times(await area('83.5,12 85,4 90,-5 103,-5 103,62 94,64 88,60 84.4,50 82.6,40 82,30 85,27 91,27 92,18 90,12', 12), loose('82,30 83,44 88,60', 14), 0.85),
      times(await area('35.5,66 36.4,57 41,52.5 45,56 48,60 53,64 56.5,70 57,78 50,84 42,85 30.5,90 31,80 36,75 41,76 41,68 38,66', 10), loose('57,72 56,84 46,92', 17), 0.8),
    );
    // Boughs swing from the trunk, ferns and flowers from the ground.
    const leaves = max(
      times(await area('17,-12 36,-12 38,3 34,12 33,20 24,15 19,10', 16), 0.75),
      times(await area('43,-12 68,-12 64,13 57,13 52,18 46,18 47,9 45,4', 14), loose('41,2 45,14 44,30', 12), 0.7),
      times(await areas(['-6,64 14,64 16,80 13,110 -6,110', '9,78 30,78 33,92 28,110 8,110'], 12), make((x, y) => smooth(102, 72, y)), 0.9),
      times(await area('35,50 41,39 46.5,44 44,53', 9), 0.5),
    );
    const gold = colour(({ r, g, b, l }) => smooth(0.12, 0.42, (r + g) / 2 - b) * smooth(0.2, 0.42, l));
    const near = times(await area('45,20 52,19 58,15 64,15 63.4,30 62,44 64,56 60,58 58,52 54.5,47.5 53,42 50,39 45.4,34', 4), not(rigid));
    const flame = await ovals([[56.25, 37.5, 1.75, 8]], 2);
    const paths = ['55.2,46 53.6,42 52,35 49,33.4 47,30 46.6,25 48.6,22.4 50.6,24', '56.4,30 55,27.4 54.2,24', '57.8,42 59.8,38 60.6,33 59.4,28.6', '57.2,32 57.6,26 59,20 61.4,15', '56.4,47 59,47.6 61.4,49 62.2,53 61.4,57'].map(along);
    const reach = ['55.2,46 53.6,42 52,35 49,33.4 47,30 46.6,25 48.6,22.4 50.6,24', '56.4,30 55,27.4 54.2,24', '57.8,42 59.8,38 60.6,33 59.4,28.6', '57.2,32 57.6,26 59,20 61.4,15', '56.4,47 59,47.6 61.4,49 62.2,53 61.4,57'].map(from);
    const nearest = (x, y) => {
      const i = Math.min(H - 1, Math.floor((y / 100) * H)) * W + Math.min(W - 1, Math.floor((x / 100) * W));
      let best = 0;
      reach.forEach((m, n) => m[i] < reach[best][i] && (best = n));
      return paths[best](x, y);
    };
    const wisps = times(near, await blur(gold, 2.5), not(flame), make((x, y, i) => 1 - smooth(1, 3.4, Math.min(...reach.map((m) => m[i])))));
    const stream = times(await area('18.6,50 22,50 25,54 30,57 28,60.5 26,63.5 31,66 37,69 37,76 30,78 27,82 22,85 14,84 22,80 24,75 22,72.6 26.5,71 26,67.5 21,64 19.6,61 24,59 25,57 21,54', 2), await blur(colour(({ r, g, b, l }) => smooth(0.13, 0.27, l) * (b > g * 0.62 || r > 0.5 ? 1 : 0)), 2));
    const a = await drift(nearest, wisps.map((v) => Math.min(1, v * 1.5)), { trust: 0.4, soft: 4 });
    const b = await drift(along('20,50 22,53 26,57 23,62 27,66 31,71 29,76 22,82'), times(stream, 0.8), { trust: 0.5, soft: 4 });
    return {
      over: [
        // Her hair of roots, with the flowers caught in it, and the roots at her hip.
        [['74,21 70,20 61,14 60.6,24 60.6,36 60.6,46 60.4,56 64,62 70,58 74,52 74.4,44 73,36 72.6,30', '66,18 66,5 70,-1 86,-1 101,-1 101,66 94,68 87,62 83.6,50 81.8,40 81,30 79,24 75,18 71,20', '34.5,68 35.5,56 41,50.5 46,54 49,58 54,62 58,68 58.5,80 50,86 42,88 29.5,93 30,78 36,73 40,74 40,69'], ({ r, g, b, l, s }) => Math.max(smooth(0.04, 0.14, r - g * 1.04) * smooth(0.09, 0.16, r), smooth(0.5, 0.65, l) * (1 - smooth(0.3, 0.5, s))), 5],
        // Leaves, never the boughs they hang from.
        [['17,-2 38,-2 39,4 35,13 34,22 24,16 19,11', '42,-2 68,-2 65,14 57,14 52,20 45,20 46,9 44,4'], ({ g, r, b, l }) => smooth(0.66, 0.78, g / (r + 0.001)) * smooth(0.12, 0.22, g - b) * smooth(0.19, 0.29, l), 2],
        [['-1,62 15,62 17,80 14,101 -1,101', '9,76 31,76 34,92 29,101 8,101'], ({ g, r, b, l, up }) => Math.max(smooth(0.035, 0.09, up) * smooth(0.9, 1.05, g / (r + 0.001)), smooth(0.5, 0.62, l)), 2],
        // The two leaves of light that flutter.
        ['53,20 56,20 56,27 53,27', ({ r, b }) => smooth(0.2, 0.45, r - b), 1],
        ['59.4,17 62,17 62,23.5 59.4,23.5', ({ r, b }) => smooth(0.2, 0.45, r - b), 1],
      ],
      rigid,
      flow: { x: a.x.map((v, i) => v + b.x[i]), y: a.y.map((v, i) => v + b.y[i]) },
      quick: await blur(max(wisps, stream).map((v) => (v > 0.03 ? 1 : 0)), 1),
      sway: max(roots, leaves),
      cloth: await blur(leaves.map((v, i) => (v > roots[i] ? 1 : 0)), 3),
      curl: await blur(roots.map((v, i) => (v >= leaves[i] ? 1 : 0)), 3),
      light: [
        max(times(flame, gold), times(await ovals([[56.25, 38, 3, 10]], 12), 0.4), times(await area('46,38 60,38 62,62 50,62', 4), rigid, colour(({ l }) => smooth(0.5, 0.8, l)), 0.45)),
        times(near, gold, not(flame)),
        times(stream, colour(({ l }) => smooth(0.3, 0.6, l))),
      ],
    };
  },

  async xalith({ colour, drift }) {
    const rigid = await areas(
      [
        // The raised hand and arm, then the body and face.
        '34.7,52.5 36.2,47.4 38.2,46.4 36.9,50 36.4,53.4 37.4,55.4 38.2,56 37.9,51.6 39.6,45.4 41.6,43.8 40.6,47.4 40.1,52 40.5,57.6 42,60 41.6,56.8 43.6,50.6 46,47.8 48.2,47.9 46.8,50.4 44.4,56 44.6,60 46.2,61.2 46,58 47.8,54 50,52 51.4,52.6 49.8,55 48.1,59.4 48.4,61.6 52.6,66 56,75.4 60,79 61,84 61,93 56,91 52,86 49,78 46,71.4 42,67.8 38,60.4 35.6,57.6',
        '58,60 59.5,54 63.6,50.4 69,48.6 69.4,46.6 68,42 66.4,35 66.3,31 68,29.6 70,32 73.4,30 75.4,33 75,38 76.4,44 79,48 82,51 85.6,54.6 88.4,59 89.8,65 89.4,73 91,80 93.4,87 86,92 62,92 61,80 59,76 57.7,73 58.4,68',
      ],
      0.7,
    );
    const teal = await blur(colour(({ r, g, b }) => smooth(0.1, 0.34, (g + b) / 2 - r * 1.06) * smooth(0.02, 0.16, g - r)), 1.4);
    // Nothing streams past the shards: it would drag their edges with it.
    const shards = blur(await areas(['39.6,12 47.4,24 49.6,46 41.4,33', '36,38 39,31 39.8,38 37.6,45', '48.4,52 50,42 54,34 54.8,44', '49.5,32 50.6,27 52.3,32 50.8,37', '52.8,50.4 53.6,47 54.4,50.4 53.6,53.6', '44.8,44.4 45.8,42 46.4,44 45.4,46.6', '40,69.6 42,72 43,78 40.6,75', '21.6,78 23,75 23.6,78 22.4,81'], 1), 9).map((v) => smooth(0.02, 0.2, v));
    const fire = times(not(shards), await area('34,18 41,20 44,33 50,30 53,42 53,52 56,58 57,44 60,32 63,34 62,42 66,46 66,52 62,54 59,60 59,74 63,80 68,78 66,90 60,93 50,91 41,87 41,78 48,76 44,68 33,60', 3), teal, not(rigid));
    const right = times(await area('79,40 82,36 84,28 88,28 88,40 91,48 91,66 87,60 80,51', 3), teal, not(rigid));
    const flame = max(fire, right);
    const hair = times(
      await area('62,10 65,-5 103,-5 103,20 98,21 93,27 86,29 88,32 81,36 76,38 75,31 70,31 67,30 64,32 62,27', 6),
      loose('66.6,30 68,26 71,27 75,32 75.4,38', 24),
      make((x, y, i) => 1 - smooth(0.1, 0.6, right[i])),
    );
    const heart = colour(({ r, g, b, l }) => smooth(0.36, 0.72, l) * smooth(0.02, 0.2, r - g) * (r > b * 0.8 ? 1 : 0.3) + smooth(0.8, 0.95, l));
    const sky = times(max(await area('-5,-9 63,-9 61,12 62,26 65.6,32 66,42 60,46 56,56 52,50 47,44 36,44 33,58 22,66 10,64 -5,60', 8), await area('78,39 84,33 92,28 103,22 103,62 96,66 91,64 90,50 88,36 82,40', 6)), not(shards), not(await blur(flame, 5)));
    const about = (x, y) => {
      if (x > 74) return [0.9, -0.42];
      const dx = x - 63;
      const dy = (y - 18) * (H / W);
      const l = Math.hypot(dx, dy) || 1;
      const k = smooth(34, 52, x);
      const v = [(dy / l) * k + 0.95 * (1 - k), (-dx / l) * k + 0.1 * (1 - k)];
      const m = Math.hypot(...v) || 1;
      return [v[0] / m, v[1] / m];
    };
    const clouds = await drift(about, sky, { trust: 0.85 });
    const rise = await drift((x, y) => (y > 77 ? (x < 52 ? [-0.85, -0.5] : [0.75, -0.65]) : [0.1, -1]), flame.map((v) => Math.min(1, v * 1.4)), { trust: 0.85, soft: 4 });
    const veins = times(rigid, teal);
    const portal = await ovals([[32, 75, 1.15, 4.8]], 1.2);
    const ribbon = times(await area('66,30 68,22 73,16 75.4,8 80,1 92,-5 92,8 82,12 79,20 72,25 69,32', 3), colour(({ r, b, l }) => smooth(0.38, 0.66, l) * (b > r * 0.85 ? 1 : 0.2)));
    return {
      rigid,
      flow: { x: clouds.x.map((v, i) => v + rise.x[i]), y: clouds.y.map((v, i) => v + rise.y[i]) },
      quick: await blur(flame.map((v) => (v > 0.04 ? 1 : 0)), 1),
      sway: max(hair, times(flame, 0.42)),
      cloth: none,
      curl: await blur(flame.map((v) => (v > 0.04 ? 1 : 0)), 2),
      light: [
        max(times(await area('64,48 76,46 88,52 92,66 86,78 78,78 70,70 64,56', 4), rigid, heart), times(await ovals([[78.4, 59, 3, 7]], 14), 0.5)),
        max(veins, times(flame, 0.35)),
        max(await ovals([[67.85, 36.8, 0.5, 0.8], [71.2, 35, 0.8, 1.4]], 2.4), times(portal, 0.8), times(ribbon, 0.6)),
      ],
    };
  },
};

await mkdir(OUT, { recursive: true });
const chosen = process.argv.slice(2);
for (const [lord, draw] of Object.entries(PAINTINGS)) {
  if (chosen.length && !chosen.includes(lord)) continue;
  const m = await draw(await open(lord));
  const free = await blur(m.rigid, 1.2);
  const write = async (name, channels) => {
    const px = Buffer.alloc(N * 3);
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) px[i * 3 + c] = Math.round(clamp(channels[c][i]) * 255);
    const info = await sharp(px, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 90, alphaQuality: 100, smartSubsample: true, ...(name === 'flow' ? { nearLossless: true, quality: 60 } : {}) }).toFile(`${OUT}${lord}-${name}.webp`);
    console.log(lord, name, Math.round(info.size / 1024) + ' KB');
  };
  const kept = (v) => v.map((x, i) => x * (1 - smooth(0.3, 0.9, free[i])));
  await write('flow', [kept(m.flow.x).map((v) => v * 0.498 + 0.502), kept(m.flow.y).map((v) => v * 0.498 + 0.502), m.quick]);
  await write('sway', [m.sway, m.cloth.map((v, i) => v * (1 - m.curl[i])), m.curl]);
  await write('light', m.light);
  await write('still', [m.rigid, m.rigid, m.rigid]);
  if (m.over) await cut(lord, m.over, m.never);
}
