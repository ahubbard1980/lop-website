// An Ascended Nexus Lord's card with its painting alive, as in the game: hair
// and cloth stirring, magic and fire moving, motes and petals drifting. What
// moves on each card, and where, comes from the game (specs.ts).
import { asset } from '../data/asset';
import { affinities, lords } from '../data/lords';
import { startPaintingMotion } from './paintingMotion';
import { SPECS, type LivingArtSpec } from './specs';

/** The card images' size. */
export const CARD_W = 822;
export const CARD_H = 1122;

/**
 * Where the game's card face lies on this site's card images, as shares of
 * the image (left, top, width, height): theirs are cut at the frame's edge.
 * Each affinity has its own frame.
 */
const FACE: Record<string, [number, number, number, number]> = {
  divinity: [0.0781, 0.0556, 0.8544, 0.8875],
  corruption: [0.0741, 0.0612, 0.8428, 0.875],
  arcane: [0.0725, 0.0565, 0.86, 0.8935],
  primal: [0.07, 0.0531, 0.8625, 0.895],
  chaos: [0.0762, 0.0625, 0.8519, 0.8847],
};

export const affinityOf = (id: string) => affinities.find((a) => a.cast.includes(id))!;

/**
 * A layer lying exactly over the card image in `face`, whatever part of the
 * image the face shows. It's placed in percentages, so it stays there as the
 * card is resized.
 */
export function layerOver(face: HTMLElement): HTMLElement {
  const img = face.querySelector('img')!;
  const scale = Math.max(img.offsetWidth / CARD_W, img.offsetHeight / CARD_H);
  const w = CARD_W * scale;
  const h = CARD_H * scale;
  const layer = document.createElement('div');
  layer.className = 'card-layer';
  layer.setAttribute('aria-hidden', 'true');
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
  Object.assign(layer.style, {
    left: pct(img.offsetLeft + (img.offsetWidth - w) / 2, face.offsetWidth),
    top: pct(img.offsetTop + (img.offsetHeight - h) / 2, face.offsetHeight),
    width: pct(w, face.offsetWidth),
    height: pct(h, face.offsetHeight),
  });
  face.append(layer);
  return layer;
}

/** The card face as the game has it, cut from this site's card image. */
const cutouts = new Map<string, Promise<string>>();
function cutout(id: string): Promise<string> {
  let made = cutouts.get(id);
  if (!made) {
    made = (async () => {
      const img = new Image();
      img.src = asset('cards', `${id}-ascended.webp`);
      await img.decode();
      const [x, y, w, h] = FACE[affinityOf(id).id];
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(w * CARD_W);
      canvas.height = Math.round(h * CARD_H);
      canvas.getContext('2d')!.drawImage(img, x * CARD_W, y * CARD_H, w * CARD_W, h * CARD_H, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
      if (!blob) throw new Error('No picture');
      return URL.createObjectURL(blob);
    })();
    cutouts.set(id, made);
    // Try again next time if the picture didn't load.
    made.catch(() => cutouts.delete(id));
  }
  return made;
}

/** A repeatable random sequence, so a card looks the same each time. The game's own, so it matches. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** The lights, motes, petals and breath laid over the painting: LivingArt in the game, without React. */
function pieces(spec: LivingArtSpec): HTMLElement[] {
  const all: HTMLElement[] = [];
  const add = (className: string, style: Record<string, string>) => {
    const el = document.createElement('span');
    el.className = className;
    for (const [name, value] of Object.entries(style)) el.style.setProperty(name, value);
    all.push(el);
    return el;
  };
  const r = seeded(7919);
  const between = ([a, b]: [number, number]) => a + r() * (b - a);
  const either = () => (r() < 0.5 ? -1 : 1);

  for (const g of spec.glows)
    add('living-art-glow', {
      left: `${g.x}%`,
      top: `${g.y}%`,
      width: `${g.size}cqw`,
      height: `${g.size}cqw`,
      '--c': g.color,
      'animation-duration': `${g.period}s`,
      'animation-delay': `${-(g.delay ?? 0)}s`,
    });
  for (const { area, count, rise, wander } of spec.motes?.areas ?? [])
    for (let i = 0; i < count; i++) {
      const period = 6 + r() * 6;
      const size = 1.8 + r() * 1.8;
      const colors = spec.motes!.colors;
      add('living-art-mote', {
        left: `${between(area.x)}%`,
        top: `${between(area.y)}%`,
        width: `${size}cqw`,
        height: `${size}cqw`,
        '--c': colors[Math.floor(r() * colors.length)],
        '--dx1': `${(r() - 0.5) * 2 * wander}cqw`,
        '--dy1': `${-rise * (0.35 + r() * 0.3)}cqw`,
        '--dx2': `${(r() - 0.5) * 2 * wander}cqw`,
        '--dy2': `${-rise * (0.8 + r() * 0.4)}cqw`,
        '--o': (0.75 + r() * 0.25).toFixed(2),
        'animation-duration': `${period.toFixed(2)}s, ${(1.1 + r() * 1.6).toFixed(2)}s`,
        'animation-delay': `${(-r() * period).toFixed(2)}s, ${(-r() * 2).toFixed(2)}s`,
      });
    }
  for (const f of spec.fallers ?? [])
    for (let i = 0; i < f.count; i++) {
      const period = between(f.period);
      const [c1, c2] = f.colors[Math.floor(r() * f.colors.length)];
      const k = 0.85 + r() * 0.3;
      add(`living-art-faller is-${f.shape}`, {
        left: `${between(f.from.x)}%`,
        top: `${between(f.from.y)}%`,
        width: `${f.size[0] * k}cqw`,
        height: `${f.size[1] * k}cqw`,
        '--fall': `${f.fall * (0.7 + r() * 0.3)}cqw`,
        '--drift': `${between(f.drift)}cqw`,
        '--spin': `${either() * (160 + r() * 200)}deg`,
        '--sway': `${1.5 + r() * 2}cqw`,
        '--c1': c1,
        '--c2': c2,
        'animation-duration': `${period.toFixed(2)}s`,
        'animation-delay': `${(-(i / f.count) * period - r()).toFixed(2)}s`,
      }).append(document.createElement('span'));
    }
  for (const j of spec.jets ?? [])
    for (let i = 0; i < j.count; i++) {
      const period = between(j.period);
      const k = 0.75 + r() * 0.35;
      const size = between(j.size);
      add(`living-art-jet${i % 3 === 0 ? ' is-ice' : ''}`, {
        left: `${between(j.from.x)}%`,
        top: `${between(j.from.y)}%`,
        width: `${size}cqw`,
        height: `${size}cqw`,
        '--c': j.colors[Math.floor(r() * j.colors.length)],
        '--dx': `${j.travel[0] * k}cqw`,
        '--dy': `${j.travel[1] * k + (r() - 0.5) * 2 * j.scatter}cqw`,
        '--o': (0.7 + r() * 0.3).toFixed(2),
        '--spin': `${either() * (90 + r() * 180)}deg`,
        'animation-duration': `${period.toFixed(2)}s`,
        'animation-delay': `${(-(i / j.count) * period - r() * 0.3).toFixed(2)}s`,
      });
    }
  if (spec.sheen) add('living-art-sheen', { '--c': spec.sheen });
  return all;
}

/**
 * Brings the Ascended card in `face` to life. Returns what stops it and
 * leaves the still card. For someone who prefers no motion, don't call it.
 */
export function bringToLife(face: HTMLElement, id: string): () => void {
  const spec = SPECS[lords[id].name];
  if (!spec) return () => {};
  const layer = layerOver(face);
  const art = document.createElement('div');
  art.className = 'living-art';
  const [x, y, w, h] = FACE[affinityOf(id).id];
  art.style.inset = `${y * 100}% ${(1 - x - w) * 100}% ${(1 - y - h) * 100}% ${x * 100}%`;
  const painting = document.createElement('div');
  painting.className = 'living-art-moving';
  art.append(painting, ...pieces(spec));
  layer.append(art);

  let stopped = false;
  let still = () => {};
  if (spec.sway || spec.heat || spec.flash) {
    cutout(id).then(
      (src) => {
        if (!stopped) still = startPaintingMotion(painting, src, spec);
      },
      () => {},
    );
  }
  return () => {
    stopped = true;
    still();
    layer.remove();
  };
}
