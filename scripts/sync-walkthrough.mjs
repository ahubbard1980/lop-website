// Copies the cards in the Rules page's walkthrough from the game (LoP-Simulator,
// beside this repository): their pictures into public/assets/cards/walkthrough,
// and what's printed on them into src/walkthrough/cards.ts. Run it after the
// game's own `npm run sync-cards`: node scripts/sync-walkthrough.mjs
//
// It stops if the lesson no longer adds up with the cards, and names any card
// whose text has changed, so the steps about it can be read again.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const game = new URL('../../LoP-Simulator/', import.meta.url);
const { CARD_DRAFTS_SNAPSHOT } = await import(new URL('src/data/cardDraftsSnapshot.ts', game));

const problems = [];
const check = (ok, message) => ok || problems.push(message);

/** The walkthrough's name for each card, and the card's permanent key in the Card Editor. */
const CARDS = {
  light: 'Divinity::Leyline of Divinity',
  acolyte: 'Divinity::Dawnsong Acolyte',
  knight: 'Divinity::Knight of the Final Light',
  skitterer: 'Prismatic::Shardling Skitterer',
  holyFire: 'Divinity::Holy Fire',
  dark: 'Corruption::Leyline of Corruption',
  skeleton: 'Corruption::Skeleton',
};
const LORDS = { curasais: 'Divinity::Curasais, Knight of Lumoria', khaz: 'Corruption::Khaz, Warlord of Bone' };

function find(key) {
  const card = CARD_DRAFTS_SNAPSHOT.find((c) => c.cardKey === key);
  if (!card) throw new Error(`The game has no published card "${key}".`);
  return card;
}

/** Card text as plain words: "{resonance:1}" is an icon on the card. */
const plain = (text) =>
  text
    .replace(/\{(?:white)?(focus|resonance):(\w+)\}/g, (_, what, n) => `${n} ${what[0].toUpperCase()}${what.slice(1)}`)
    .replace(/\{(\w+)\}/g, ' $1 ')
    .replace(/\*/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ (?=[:.,])/g, '')
    .trim();

/** One panel of a Nexus Lord's card: its heading, then its text. */
function ability(text, label) {
  const edict = text.match(/^\{(?:white)?focus:(\w+)\}/);
  if (edict) return { label: `Edict · ${edict[1]} Focus`, text: plain(text.slice(edict[0].length)) };
  const ascension = text.match(/^\{ascension\w*:(\d+)\}/);
  if (ascension) return { label: `Ascension · ${ascension[1]}`, text: plain(text.slice(ascension[0].length)) };
  const named = text.match(/^\*(.+?)\*\s*-\s*/);
  if (named) return { label: named[1], text: plain(text.slice(named[0].length)) };
  return { label, text: plain(text) };
}

const pictures = path('../public/assets/cards/walkthrough/');
mkdirSync(pictures, { recursive: true });

const cards = {};
for (const [id, key] of Object.entries(CARDS)) {
  const { name, cost, power, toughness, rulesText, imageUrl } = find(key);
  copyFileSync(new URL(`public${imageUrl.split('?')[0]}`, game), `${pictures}${id}.webp`);
  cards[id] = { name, cost, power, toughness, text: plain(rulesText ?? '') };
}

const lords = {};
for (const [id, key] of Object.entries(LORDS)) {
  const front = find(`${key}::front`);
  const back = find(`${key}::back`);
  const face = (card) => [...card.nlBoxTexts.map((text) => ability(text)), ability(card.rulesText, 'Passive ability')];
  lords[id] = {
    name: front.name,
    life: front.health,
    ascension: Number(front.nlBoxTexts.join().match(/\{ascension\w*:(\d+)\}/)?.[1]),
    front: face(front),
    back: face(back),
  };
  check(lords[id].front.length === 3 && lords[id].back.length === 3, `${front.name} no longer has three panels on each face.`);
}

// What the lesson's arithmetic depends on.
const { acolyte, knight, skeleton } = cards;
check(acolyte.cost === 1, 'The Acolyte no longer costs 1, so one Leyline no longer pays for it on turn one.');
check(knight.cost === 2, 'The Knight no longer costs 2, so two Leylines no longer pay for it on turn two.');
check(acolyte.power === 1 && acolyte.toughness === 1, 'The Acolyte is no longer a 1/1, so it no longer attacks as a 3/3.');
check(skeleton.power === 1 && skeleton.toughness === 1, "Khaz's Skeleton is no longer a 1/1.");
check(/gain 1 focus/i.test(knight.text), 'The Knight no longer gives 1 Focus.');
check(/first time .*gain focus.*\+1\/\+1/i.test(acolyte.text), 'The Acolyte no longer gets +1/+1 for gaining Focus.');
check(/first time a Knight enters .*\+1\/\+1/i.test(lords.curasais.front[2].text), "Curasais's first Knight each turn no longer gives +1/+1.");
check(lords.khaz.front[0].label === 'Edict · 1 Focus' && /Skeleton/.test(lords.khaz.front[0].text), 'Khaz no longer raises a Skeleton for 1 Focus.');
check(lords.curasais.life === 20 && lords.khaz.life === 20, 'The Lords no longer both start with 20 Life.');

// The lesson deals the same cards as the first two turns of the game's tutorial.
const DEALT = ['light', 'light', 'light', 'acolyte', 'knight', 'skitterer', 'holyFire', 'light'].map((id) => cards[id].name);
const tutorial = readFileSync(new URL('src/tutorial/decks.ts', game), 'utf8');
const top = tutorial.slice(tutorial.indexOf('const PLAYER_TOP'), tutorial.indexOf('const OPPONENT_TOP'));
const dealt = [...top.matchAll(/^\s*\[(?:L1|'([^']+)'|"([^"]+)")/gm)].slice(0, 8).map((m) => m[1] ?? m[2] ?? cards.light.name);
check(dealt.join() === DEALT.join(), `The tutorial now deals ${dealt.join(', ')}.`);

if (problems.length) {
  console.error(`The walkthrough no longer matches the game:\n- ${problems.join('\n- ')}\nChange src/walkthrough/lesson.ts, then the checks in this script.`);
  process.exit(1);
}

const file = path('../src/walkthrough/cards.ts');
const before = existsSync(file) ? readFileSync(file, 'utf8') : '';
const json = (value) => JSON.stringify(value, null, 2);
writeFileSync(
  file,
  `// Made by scripts/sync-walkthrough.mjs from the game's published cards. Don't edit it here.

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

export const CARDS = ${json(cards)} satisfies Record<string, Card>;

export const LORDS = ${json(lords)} satisfies Record<string, Lord>;
`,
);
if (before) {
  for (const [id, card] of Object.entries({ ...cards, ...lords })) {
    if (!before.includes(json({ [id]: card }).slice(4, -2))) console.log(`${card.name} has changed. Read its steps in src/walkthrough/lesson.ts again.`);
  }
}
console.log('The walkthrough matches the game.');
