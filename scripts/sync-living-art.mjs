// Copies the Ascended Nexus Lords' living art from the game (LoP-Simulator,
// beside this repository) into src/living, so both show the same thing.
// Run it after changing it there: node scripts/sync-living-art.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (p) => fileURLToPath(new URL(p, import.meta.url));
const game = (p) => readFileSync(path(`../../LoP-Simulator/src/${p}`), 'utf8').replace(/\r\n/g, '\n');
const note = (from) => `Made by scripts/sync-living-art.mjs from the game's ${from}. Change it there.`;

/** The text from `start` up to `end`, which must both be in it. */
function cut(text, start, end) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error(`"${from < 0 ? start : end}" isn't in the game's file any more.`);
  return text.slice(from, to);
}

const specs = cut(game('components/LivingArt.tsx'), 'interface Glow', 'export function livingArtFor')
  .replace(/^interface /gm, 'export interface ')
  .replace('const SPECS:', 'export const SPECS:');
writeFileSync(path('../src/living/specs.ts'), `// ${note('src/components/LivingArt.tsx')}\n\n${specs.trim()}\n`);

const painting = game('components/livingArtGL.ts').replace("'./LivingArt'", "'./specs'");
writeFileSync(path('../src/living/paintingMotion.ts'), `// ${note('src/components/livingArtGL.ts')}\n\n${painting}`);

const css = cut(game('index.css'), '/* Living art (LivingArt.tsx)', '.card-header {');
writeFileSync(path('../src/living/living-art.css'), `/* ${note('src/index.css')} */\n${css}`);
