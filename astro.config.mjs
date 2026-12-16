// @ts-check
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { defineConfig } from 'astro/config';

/**
 * A short code that changes whenever a file in this folder does. Browsers keep
 * everything in /assets for a year, so a file that changes needs a new address.
 * @param {string} folder
 */
const version = (folder) => {
  const dir = new URL(`./public/assets/${folder}/`, import.meta.url);
  const hash = createHash('sha256');
  for (const name of readdirSync(dir).sort()) hash.update(name).update(readFileSync(new URL(name, dir)));
  return hash.digest('hex').slice(0, 10);
};

// https://astro.build/config
export default defineConfig({
  vite: {
    define: {
      __ASSET_VERSIONS__: JSON.stringify({ cards: version('cards'), film: version('film') }),
    },
  },
});
