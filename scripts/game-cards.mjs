// The published cards in the game (LoP-Simulator, beside this repository), for
// the scripts that copy some of them here.
import { copyFileSync } from 'node:fs';

export const game = new URL('../../LoP-Simulator/', import.meta.url);
const { CARD_DRAFTS_SNAPSHOT } = await import(new URL('src/data/cardDraftsSnapshot.ts', game));

/** A card, by its permanent key in the Card Editor. */
export function find(key) {
  const card = CARD_DRAFTS_SNAPSHOT.find((c) => c.cardKey === key);
  if (!card) throw new Error(`The game has no published card "${key}".`);
  return card;
}

export const copyPicture = (card, to) => copyFileSync(new URL(`public${card.imageUrl.split('?')[0]}`, game), to);

/** Card text as plain words: "{resonance:1}" is an icon on the card. */
export const plain = (text) =>
  text
    .replace(/\{(?:white)?(focus|resonance):(\w+)\}/g, (_, what, n) => `${n} ${what[0].toUpperCase()}${what.slice(1)}`)
    .replace(/\{(\w+)\}/g, ' $1 ')
    .replace(/\*/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ (?=[:.,])/g, '')
    .trim();
