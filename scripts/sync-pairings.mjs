// Copies the cards in src/data/pairings.ts from the game (LoP-Simulator, beside
// this repository): their pictures into public/assets/cards/pairings, and what's
// printed on them into src/data/pairingCards.ts. Run it after the game's own
// `npm run sync-cards`: node scripts/sync-pairings.mjs
//
// It names any card whose text has changed, so its reasons can be read again.
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pairings } from '../src/data/pairings.ts';
import { copyPicture, find, plain } from './game-cards.mjs';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const pictures = path('../public/assets/cards/pairings/');
const file = path('../src/data/pairingCards.ts');

/** The old text of each card, by key. */
const before = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8').match(/= (\{[\s\S]*\});\s*$/)[1]) : {};

const cards = {};
for (const [lord, three] of Object.entries(pairings)) {
  if (three.length !== 3) throw new Error(`${lord} has ${three.length} cards, not three.`);
  for (const { card: key } of three) {
    const card = find(key);
    const type = card.secondaryTypes?.length ? `${card.type} · ${card.secondaryTypes.join(' ')}` : card.type;
    const stats = card.power !== undefined ? `${card.power}/${card.toughness}. ` : '';
    cards[key] = {
      name: card.name,
      file: key.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
      type,
      text: `Costs ${card.cost} Resonance. ${stats}${plain(card.rulesText ?? '')}`,
    };
    if (before[key] && before[key].text !== cards[key].text) console.log(`${card.name} has changed. Read its reason for ${lord} in src/data/pairings.ts again.`);
  }
}

mkdirSync(pictures, { recursive: true });
const wanted = new Set(Object.values(cards).map((card) => `${card.file}.webp`));
for (const name of readdirSync(pictures)) if (!wanted.has(name)) rmSync(pictures + name);
for (const [key, card] of Object.entries(cards)) copyPicture(find(key), `${pictures}${card.file}.webp`);

writeFileSync(
  file,
  `// Made by scripts/sync-pairings.mjs from the game's published cards. Don't edit it here.

export interface PairingCard {
  name: string;
  /** Its picture, /assets/cards/pairings/<file>.webp. */
  file: string;
  type: string;
  /** What the card says, for anyone who can't see the picture. */
  text: string;
}

export const pairingCards: Record<string, PairingCard> = ${JSON.stringify(cards, null, 2)};
`,
);
console.log(`${wanted.size} cards copied for ${Object.keys(pairings).length} Nexus Lords.`);
