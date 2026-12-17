// The walkthrough on the Rules page: the first two turns of the game's
// tutorial, as a lesson anyone can read without playing. Every step restores
// the whole table, so they can be visited in any order. Both players decline
// to respond throughout. The cards come from cards.ts, which
// scripts/sync-walkthrough.mjs copies from the game and checks against this.
import { CARDS, LORDS, type Ability } from './cards';

export type CardId = keyof typeof CARDS;
export type LordId = keyof typeof LORDS;

export interface Step {
  phase: string;
  title: string;
  /** The button that moves on. The last step has none. */
  action?: string;
  /** On the line across the table. It opens the card in `reads`. */
  caption: string;
  reads?: PieceId | LordId;
  /** Two paragraphs; <b> marks a game term. */
  text: string;
  note: string;
  /** The card the action is about, and the others that light up with it. */
  target?: PieceId;
  also?: PieceId[];
  /** Where on the field the target lands, in % from the left. */
  zone?: number;
  /** The number that lights up. */
  glow?: 'khazLife' | 'khazFocus' | 'curasaisFocus';
  /** The section of the rules it's about. */
  rule: [id: string, label: string];
}

const { acolyte, knight, skeleton } = CARDS;
const size = (card: { power: number; toughness: number }, plus = 0) => [card.power + plus, card.toughness + plus];
const ACOLYTE = size(acolyte);
/** +1/+1 from Curasais, and another from its own ability. */
const BOOSTED = size(acolyte, 2);
const LIFE = LORDS.khaz.life;
const LEFT = LIFE - BOOSTED[0];

export const STEPS: Step[] = [
  {
    phase: 'Setup',
    title: 'Your opening hand',
    action: 'Keep these six',
    caption: '6 cards in hand',
    text: `Your Nexus Lord, <b>Curasais</b>, starts on the field. Bring Khaz from <b>${LIFE} Life</b> to zero to win.`,
    note: 'Draw six cards. You can swap any number once for free. Keep these six to summon your Acolyte on turn one.',
    rule: ['deck', 'Setup rules'],
  },
  {
    phase: 'Turn 1 · Start',
    title: 'Play a Leyline',
    action: 'Play Leyline',
    caption: CARDS.light.name,
    reads: 'light1',
    target: 'light1',
    zone: 29,
    text: 'You both draw a card, even on turn one. You have <b>Initiative</b>, so you go first.',
    note: 'Play the glowing Leyline of Divinity. Each of you can play <b>one Leyline</b> per turn. This won’t use your Action.',
    rule: ['turn', 'Turn order'],
  },
  {
    phase: 'Turn 1 · Action',
    title: 'Call the Acolyte',
    action: 'Summon Acolyte',
    caption: `Acolyte · Cost ${acolyte.cost}`,
    reads: 'acolyte',
    target: 'acolyte',
    also: ['light1'],
    zone: 65,
    text: 'Khaz plays his Leyline too. You take the first <b>Action</b>.',
    note: `Turn your Leyline sideways to <b>Channel</b> 1 Resonance. Spend it to summon ${acolyte.name}. Its <b>${ACOLYTE.join('/')}</b> means ${ACOLYTE[0]} Attack and ${ACOLYTE[1]} Defense.`,
    rule: ['resources', 'Paying costs'],
  },
  {
    phase: 'Turn 1 · Action',
    title: 'Khaz passes',
    action: 'Pass',
    caption: 'Exhausted and Bound',
    reads: 'acolyte',
    also: ['acolyte'],
    text: 'Your Acolyte enters sideways, or <b>exhausted</b>. It’s also <b>Bound</b>, so it can’t attack this turn.',
    note: 'You both act during the <b>same turn</b>. Khaz passes, so you can act again or pass. Two passes in a row end this phase.',
    rule: ['creatures', 'Creature rules'],
  },
  {
    phase: 'Turn 1 · Concentrate',
    title: 'Save it for later',
    action: 'See Khaz concentrate',
    caption: 'Leyline · 1 Focus',
    reads: 'dark1',
    target: 'dark1',
    text: 'Your Leyline is exhausted. Khaz kept his ready.',
    note: 'He can <b>Concentrate</b> by turning his matching Leyline sideways to gain <b>1 Focus</b>. His Nexus Lord can spend it next turn.',
    rule: ['resources', 'Focus rules'],
  },
  {
    phase: 'Turn 1 · End',
    title: 'Pass Initiative',
    action: 'Start turn two',
    caption: 'Khaz keeps 1 Focus',
    reads: 'khaz',
    glow: 'khazFocus',
    text: 'Khaz keeps his <b>Focus</b>. Any unspent Resonance disappears. Your Acolyte is no longer Bound.',
    note: 'Initiative passes to Khaz. At the start of turn two, you’ll both ready your cards and draw one.',
    rule: ['turn', 'Turn order'],
  },
  {
    phase: 'Turn 2 · Start',
    title: 'Build your power',
    action: 'Play second Leyline',
    caption: 'Second Leyline',
    reads: 'light2',
    target: 'light2',
    zone: 46,
    text: 'Khaz goes first and plays his second Leyline. Your Acolyte is upright and <b>ready</b> to attack.',
    note: 'Play your second Leyline. Now you can pay for a Knight before you send the Acolyte into combat.',
    rule: ['turn', 'Turn order'],
  },
  {
    phase: 'Turn 2 · Action',
    title: 'Khaz raises the dead',
    action: 'Resolve his Edict',
    caption: 'Khaz · Spend 1 Focus',
    reads: 'khaz',
    glow: 'khazFocus',
    text: 'Khaz acts first. Select his card to see his <b>Edict</b>, a Nexus Lord ability that costs <b>1 Focus</b>.',
    note: `He spends his saved Focus to raise a <b>${size(skeleton).join('/')} Skeleton</b>. Using an Edict means he can’t Concentrate this turn.`,
    rule: ['lord', 'Lord abilities'],
  },
  {
    phase: 'Turn 2 · Action',
    title: 'Summon a Knight',
    action: 'Summon Knight',
    caption: `Knight · Cost ${knight.cost}`,
    reads: 'knight',
    target: 'knight',
    also: ['light1', 'light2'],
    zone: 84,
    text: `The Skeleton enters exhausted. Your Acolyte could attack for ${ACOLYTE[0]}. What if you summon a Knight first?`,
    note: `Channel both Leylines to pay <b>${knight.cost} Resonance</b> for ${knight.name}.`,
    rule: ['resources', 'Paying costs'],
  },
  {
    phase: 'Turn 2 · Action',
    title: 'Two bonuses',
    action: 'Choose the Acolyte',
    caption: 'Curasais · +1/+1',
    reads: 'curasais',
    target: 'acolyte',
    also: ['knight'],
    text: 'Read the bottom of <b>Curasais’s card</b>. Your first Knight this turn gives one ally <b>+1/+1</b>. Choose your Acolyte.',
    note: 'The Knight gives you <b>1 Focus</b>. Your first Focus gain each turn gives the Acolyte another <b>+1/+1</b>.',
    rule: ['lord', 'Lord abilities'],
  },
  {
    phase: 'Turn 2 · Combat',
    title: 'Strike now',
    action: 'Attack Khaz',
    caption: `Acolyte · ${BOOSTED[0]} Attack`,
    reads: 'acolyte',
    target: 'acolyte',
    glow: 'curasaisFocus',
    text: `Your Acolyte is a <b>${BOOSTED.join('/')}</b> until the turn ends. You can attack right after your Action, before Khaz gets another one.`,
    note: 'Exhaust the Acolyte to attack. The Skeleton is still sideways, so it <b>can’t block</b>.',
    rule: ['combat', 'Combat rules'],
  },
  {
    phase: 'Turn 2 · Combat',
    title: 'First blood',
    caption: `${BOOSTED[0]} damage to Khaz`,
    reads: 'khaz',
    glow: 'khazLife',
    text: `No one responds. Your Acolyte hits Khaz for <b>${BOOSTED[0]} damage</b>. He drops from ${LIFE} Life to <b>${LEFT}</b>.`,
    note: 'Khaz gets the next Action. The turn is still going. Try a full five-turn lesson with Curasais in the game.',
    rule: ['combat', 'Combat rules'],
  },
];

/** What floats over the table when a step is reached from the one before. */
export const FLASHES: Record<number, string> = { 5: '+1 Focus', 8: '−1 Focus', 10: '+2 / +2', 11: `−${BOOSTED[0]} Life` };

/** The step the Acolyte strikes in. The blow lands in the next. */
export const STRIKE = 10;

// --- The cards on the table

/** Every card that takes part, and whose picture it has. */
export const PIECES = {
  light1: 'light',
  light2: 'light',
  light3: 'light',
  acolyte: 'acolyte',
  knight: 'knight',
  skitterer: 'skitterer',
  holyFire: 'holyFire',
  light4: 'light',
  dark1: 'dark',
  dark2: 'dark',
  skeleton: 'skeleton',
} as const satisfies Record<string, CardId>;
export type PieceId = keyof typeof PIECES;

/** Your cards in the order you get them: six to start, then one a turn. The game's tutorial deals the same. */
const DRAWN: PieceId[] = ['light1', 'light2', 'light3', 'acolyte', 'knight', 'skitterer', 'holyFire', 'light4'];

export interface Place {
  /** In % of the field. */
  x: number;
  y: number;
  exhausted: boolean;
  /** Attack and Defense. */
  stats?: string;
}

const YOURS = 67;
const HIS = 30;

/** The cards on the field at a step. */
export function field(i: number): Partial<Record<PieceId, Place>> {
  const second = i >= 6;
  const table: Partial<Record<PieceId, Place>> = {};
  if (i >= 2) {
    table.light1 = { x: 29, y: YOURS, exhausted: (i >= 3 && i < 6) || i >= 9 };
    table.dark1 = { x: second ? 14 : 32, y: HIS, exhausted: i === 5 };
  }
  if (i >= 3) table.acolyte = { x: 65, y: YOURS, exhausted: !second || i > STRIKE, stats: (i >= STRIKE ? BOOSTED : ACOLYTE).join(' / ') };
  if (second) table.dark2 = { x: 32, y: HIS, exhausted: false };
  if (i >= 7) table.light2 = { x: 46, y: YOURS, exhausted: i >= 9 };
  if (i >= 8) table.skeleton = { x: 53, y: HIS, exhausted: true, stats: size(skeleton).join(' / ') };
  if (i >= 9) table.knight = { x: 84, y: YOURS, exhausted: true, stats: size(knight).join(' / ') };
  return table;
}

/** Your hand at a step. */
export function hand(i: number): PieceId[] {
  const table = field(i);
  return DRAWN.slice(0, i === 0 ? 6 : i >= 6 ? 8 : 7).filter((id) => !table[id]);
}

export const khazHand = (i: number) => (i === 1 ? 7 : 6);

/** The Lords' Life, Focus and Ascension counters at a step. */
export const lords = (i: number): Record<LordId, { life: number; focus: number; counters: number }> => ({
  curasais: { life: LORDS.curasais.life, focus: i >= STRIKE ? 1 : 0, counters: i >= STRIKE ? 1 : 0 },
  khaz: { life: i > STRIKE ? LEFT : LIFE, focus: i >= 5 && i < 8 ? 1 : 0, counters: 0 },
});

// --- The cards up close

/** Said beside a card opened from the table. */
export const READING: Partial<Record<PieceId, string>> = {
  light1: `The Divinity symbol matches your Acolyte. Turning this Leyline sideways to Channel pays its cost of ${acolyte.cost}.`,
  light2: `This is your second source of Resonance. Each ready Leyline of Divinity can pay 1 of the Knight’s cost of ${knight.cost}.`,
  acolyte: `The top left shows a cost of ${acolyte.cost}. The bottom corners show ${ACOLYTE[0]} Attack and ${ACOLYTE[1]} Defense. The first time you gain Focus each turn, both increase by 1 for the rest of that turn.`,
  dark1: 'The Corruption symbol matches Khaz, so he can use the Concentrate ability to gain 1 Focus.',
  knight: `This Knight costs ${knight.cost} Resonance. It gives you 1 Focus as soon as it enters, even though it enters exhausted.`,
};

/** A box on a Lord's 822 × 1122 card, in %: left, top, width, height. */
type Box = [number, number, number, number];
const LIFE_BOX: Box = [10, 86, 17, 8];

/** Where each ability in cards.ts is printed. Move these if the cards' layout changes. */
const PANELS: Record<LordId, Record<Face, Box[]>> = {
  curasais: {
    front: [[49, 32, 43, 13], [48, 48, 45, 30], [25, 79, 69, 14]],
    back: [[49, 43, 44, 19], [48, 63, 45, 15], [25, 79, 69, 14]],
  },
  khaz: {
    front: [[48, 36, 45, 11], [48, 49, 45, 29], [24, 79, 69, 14]],
    back: [[48, 34, 45, 27], [48, 62, 45, 16], [24, 79, 69, 14]],
  },
};

export type Face = 'front' | 'back';
export const abilities = (id: LordId, face: Face): (Ability & { box: Box })[] =>
  LORDS[id][face].map((ability, n) => ({ ...ability, box: PANELS[id][face][n] }));

/** What to notice on a Lord's card at a step: which ability (or their Life), and why. */
export function hint(id: LordId, i: number): { panel: number | null; box: Box; text: string } {
  const at = (panel: number, text: string) => ({ panel, box: PANELS[id].front[panel], text });
  if (id === 'curasais') {
    if (i >= STRIKE) return at(2, 'Curasais gave the Acolyte +1/+1. Its own ability supplied the other +1/+1.');
    if (i >= 8) return at(2, `${knight.name} is your first Knight this turn. Choose the Acolyte for the bonus.`);
    if (i >= 3) return at(1, 'The Acolyte is a Soldier. Curasais needs a Knight to earn an Ascension counter.');
    return at(2, 'Curasais starts on the field. His first Knight each turn can strengthen a creature you control.');
  }
  if (i > STRIKE) return { panel: null, box: LIFE_BOX, text: `Khaz started with ${LIFE} Life. After the Acolyte hit him for ${BOOSTED[0]}, he has ${LEFT} left.` };
  if (i >= 8) return at(0, 'Khaz spent his Focus. His new Skeleton entered exhausted, so it can’t block this turn.');
  if (i >= 5) return at(0, 'Khaz saved 1 Focus for this Edict. It lets him raise a Skeleton on turn two.');
  return at(0, 'Khaz needs 1 Focus to raise a Skeleton. Watch what he does with his Leyline.');
}
