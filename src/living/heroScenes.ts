// How each of the hero's paintings moves. What moves, and where, is drawn in
// the motion maps (scripts/make-hero-motion.mjs); these are the speeds and
// strengths. Distances are in the painting's own pixels, 1881 x 836.

/** One of a painting's three groups of lights. */
export interface Glow {
  /** Added light at the brightest, and what's always added. */
  depth: number;
  base?: number;
  /** Pulses a second. */
  rate: number;
  /** 1 swells evenly; higher is a brief flash with a rest between. */
  sharp?: number;
  /** How much it gutters like a flame, 0 to 1. */
  flicker?: number;
  /** The pulse travels this way, a wave every so many pixels… */
  along?: [x: number, y: number];
  /** …or outward from a point. */
  outward?: { x: number; y: number; every: number };
  /** The colour of the light it throws beyond its own. */
  tint: [number, number, number];
}

/** Something that floats or flutters in one piece. */
export interface Floater {
  x: number;
  y: number;
  /** Half its length and width, and the angle of its length. */
  long: number;
  wide: number;
  angle?: number;
  /** How far it rises and falls, and how far it rocks, in radians. */
  bob?: number;
  rock?: number;
  /** Seconds a cycle. */
  every: number;
  /** Beats its wings, closing them by this much. */
  flap?: number;
}

export interface HeroScene {
  /** How far hair, cloth, and roots or flags swing at most. */
  hair?: number;
  cloth?: number;
  curl?: number;
  /** Flags ripple along the wind, where roots each stir in their own time. */
  flags?: boolean;
  /** What curls is the northern lights: long slow folds. */
  aurora?: boolean;
  /** Hair, cloth and leaves lie over the rest of the painting, which never stretches with them. */
  layered?: boolean;
  /** Roots that grow from two places, x and y each, and roll outward from there. Its cloth is then leaves. */
  roots?: [number, number, number, number];
  wind: [number, number];
  /** How far clouds drift before they renew, and how many times a second they do. */
  cloud: [reach: number, rate: number];
  /** The same for fire, water and breath. */
  fire?: [reach: number, rate: number];
  glows: [Glow, Glow, Glow];
  floaters?: Floater[];
}

export const HERO_SCENES: Record<string, HeroScene> = {
  seris: {
    hair: 11,
    cloth: 13,
    curl: 3.4,
    flags: true,
    layered: true,
    wind: [0.98, 0.2],
    cloud: [46, 0.1],
    glows: [
      // The sun behind its veil of cloud.
      { depth: 0.2, base: 0, rate: 0.11, flicker: 0.12, tint: [1, 0.62, 0.22] },
      // Sunlight slipping down the blade and over the armour.
      { depth: 0.75, rate: 0.12, sharp: 26, along: [-1500, 340], tint: [1, 0.78, 0.42] },
      // The citadel's windows and the campfires.
      { depth: 0.55, rate: 0.35, flicker: 0.75, along: [90, 60], tint: [1, 0.55, 0.2] },
    ],
  },
  valthorian: {
    hair: 12,
    cloth: 10,
    curl: 3.2,
    flags: true,
    wind: [0.99, -0.08],
    cloud: [50, 0.11],
    glows: [
      // The fissures in his armour, breathing out from the breastbone.
      { depth: 0.85, base: -0.1, rate: 0.23, sharp: 2, outward: { x: 1208, y: 590, every: 620 }, tint: [1, 0.16, 0.04] },
      // The runes wake one after another, hilt to point.
      { depth: 1.1, base: -0.12, rate: 0.2, sharp: 5, along: [-1050, 120], tint: [1, 0.34, 0.08] },
      // The eye, and the sun burning low.
      { depth: 0.6, rate: 0.17, flicker: 0.4, tint: [1, 0.22, 0.05] },
    ],
  },
  seralyth: {
    curl: 7,
    aurora: true,
    wind: [-0.96, 0.28],
    cloud: [34, 0.042],
    fire: [26, 0.42],
    glows: [
      // Curtains of aurora.
      { depth: 0.5, base: -0.1, rate: 0.06, sharp: 1.6, along: [330, 120], tint: [0.12, 0.95, 0.3] },
      // Frost pouring from the jaws.
      { depth: 0.75, rate: 0.36, sharp: 2.4, outward: { x: 1254, y: 362, every: 400 }, tint: [0.35, 0.68, 1] },
      // Lit windows, stars, and gold on the river.
      { depth: 0.42, base: 0.04, rate: 0.085, flicker: 0.1, along: [170, 90], tint: [1, 0.62, 0.22] },
    ],
  },
  // One slow breeze moves all of it.
  elowen: {
    curl: 10,
    cloth: 5,
    layered: true,
    roots: [1500, 250, 1190, 650],
    wind: [0.98, -0.2],
    cloud: [30, 0.1],
    fire: [20, 0.24],
    glows: [
      // The leaf of flame breathes, and its light on her hand with it.
      { depth: 0.2, base: -0.04, rate: 0.16, flicker: 0.14, tint: [1, 0.6, 0.12] },
      // The same breath runs out along the wisps.
      { depth: 0.24, rate: 0.16, sharp: 1.6, outward: { x: 1058, y: 350, every: 430 }, tint: [1, 0.66, 0.2] },
      // Sun on the stream.
      { depth: 0.5, base: -0.05, rate: 0.3, flicker: 0.45, along: [110, 46], tint: [0.9, 0.75, 0.35] },
    ],
    floaters: [
      { x: 1021, y: 199, long: 27, wide: 30, angle: -0.35, bob: 6, rock: 0.07, every: 6.4 },
      { x: 1141, y: 168, long: 25, wide: 27, angle: 0.3, bob: 6, rock: 0.07, every: 7.6 },
    ],
  },
  xalith: {
    hair: 12,
    curl: 5,
    wind: [0.97, -0.24],
    cloud: [44, 0.1],
    fire: [30, 0.5],
    glows: [
      // The heart beats, and it runs out through the cracks.
      { depth: 0.72, base: -0.1, rate: 0.42, sharp: 3, outward: { x: 1476, y: 492, every: 520 }, tint: [1, 0.22, 0.62] },
      // The veins in the arm, and the fire that feeds them.
      { depth: 0.8, rate: 0.3, sharp: 2, outward: { x: 1476, y: 492, every: 560 }, tint: [0.05, 0.75, 0.95] },
      // The eyes, the portal, and light through the mane.
      { depth: 0.55, rate: 0.16, flicker: 0.3, along: [520, -160], tint: [0.8, 0.4, 1] },
    ],
    floaters: [
      { x: 838, y: 246, long: 158, wide: 66, angle: 1.02, bob: 9, rock: 0.016, every: 9 },
      { x: 969, y: 361, long: 76, wide: 38, angle: -0.96, bob: 8, rock: 0.035, every: 7.3 },
      { x: 714, y: 318, long: 52, wide: 28, angle: -1.2, bob: 8, rock: 0.05, every: 6.4 },
      { x: 952, y: 270, long: 32, wide: 18, angle: 1.4, bob: 7, rock: 0.07, every: 5.6 },
      { x: 855, y: 369, long: 17, wide: 10, angle: -1.2, bob: 6, rock: 0.1, every: 4.8 },
      { x: 1005, y: 420, long: 19, wide: 11, angle: 1.5, bob: 6, rock: 0.1, every: 5.3 },
      { x: 776, y: 618, long: 34, wide: 18, angle: 0.85, bob: 7, rock: 0.05, every: 8 },
      { x: 423, y: 648, long: 22, wide: 13, angle: -0.9, bob: 5, rock: 0.05, every: 7 },
    ],
  },
};
