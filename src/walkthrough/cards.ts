// Made by scripts/sync-walkthrough.mjs from the game's published cards. Don't edit it here.

export interface Card {
  name: string;
  cost?: number;
  power?: number;
  toughness?: number;
  text: string;
}
export interface Ability {
  label: string;
  text: string;
}
export interface Lord {
  name: string;
  life: number;
  /** How many counters the Lord needs to Ascend. */
  ascension: number;
  /** The card's three panels, from the top down. */
  front: Ability[];
  back: Ability[];
}

export const CARDS = {
  "light": {
    "name": "Leyline of Divinity",
    "text": "exhaust: Channel 1 Resonance. Concentrate exhaust: Gain 1 focus. Activate only if your affinity is divinity."
  },
  "acolyte": {
    "name": "Dawnsong Acolyte",
    "cost": 1,
    "power": 1,
    "toughness": 1,
    "text": "The first time each turn you gain focus, this gets +1/+1 until end of turn."
  },
  "knight": {
    "name": "Knight of the Final Light",
    "cost": 2,
    "power": 2,
    "toughness": 2,
    "text": "Swiftstrike When this is summoned, gain 1 focus."
  },
  "skitterer": {
    "name": "Shardling Skitterer",
    "cost": 3,
    "power": 2,
    "toughness": 2,
    "text": "Rush (This enters the field ready and isn't Bound.)"
  },
  "holyFire": {
    "name": "Holy Fire",
    "cost": 2,
    "text": "Intervene 1 (You may cast this as an interrupt if you paid 1 Resonance in addition to its cost.) Choose a creature and inflict X damage to it where X is your intelligence +1."
  },
  "dark": {
    "name": "Leyline of Corruption",
    "text": "exhaust: Channel 1 Resonance. Concentrate exhaust: Gain 1 focus. Activate only if your affinity is Corruption."
  },
  "skeleton": {
    "name": "Skeleton",
    "power": 1,
    "toughness": 1,
    "text": ""
  }
} satisfies Record<string, Card>;

export const LORDS = {
  "curasais": {
    "name": "Curasais, Knight of Lumoria",
    "life": 20,
    "ascension": 7,
    "front": [
      {
        "label": "Edict · 1 Focus",
        "text": "Conjure a 1/1 divine Knight with Steadfast."
      },
      {
        "label": "Ascension · 7",
        "text": "When a knight enters the field under your control, put an Ascension counter on this. When this has 7 Ascension counters, Ascend. When this Ascends, put an Inspire counter on this."
      },
      {
        "label": "Passive ability",
        "text": "The first time a Knight enters the field under your control each turn, choose a creature you control, it gets +1/+1 until end of turn."
      }
    ],
    "back": [
      {
        "label": "Edict · 2 Focus",
        "text": "Conjure a 1/1 divine Knight with Steadfast. Put an Inspire counter on this."
      },
      {
        "label": "Inspired Stand",
        "text": "Remove three Inspire counters from this: Creatures you control cannot be destroyed this turn."
      },
      {
        "label": "Passive ability",
        "text": "At the start of each turn, choose a Knight you control and put X +1/+1 counters on it, where X is the number of Inspire counters on this."
      }
    ]
  },
  "khaz": {
    "name": "Khaz, Warlord of Bone",
    "life": 20,
    "ascension": 5,
    "front": [
      {
        "label": "Edict · 1 Focus",
        "text": "Conjure a 1/1 corrupt Skeleton."
      },
      {
        "label": "Ascension · 5",
        "text": "When a creature you control dies, put an Ascension counter on this. When this Ascends, put a Marrow counter on this."
      },
      {
        "label": "Passive ability",
        "text": "The first time one or more non-token creatures you control die each turn, you may pay 1 Resonance, if you do, conjure a 1/1 corrupt Skeleton."
      }
    ],
    "back": [
      {
        "label": "Edict · 2 Focus",
        "text": "Conjure X 1/1 corrupt Skeletons, where X is 1 plus the number of Marrow counters on this. Then put a Marrow counter on this."
      },
      {
        "label": "Marrowforge",
        "text": "Remove two Marrow counters: Skeletons you control get +1/+1 until end of turn."
      },
      {
        "label": "Passive ability",
        "text": "The first time one or more non-token Skeletons you control die each turn, you may pay 1 Resonance, if you do, conjure two 1/1 corrupt Skeletons."
      }
    ]
  }
} satisfies Record<string, Lord>;
