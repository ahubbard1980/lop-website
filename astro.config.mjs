// @ts-check
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { basename, join } from 'node:path';
import { defineConfig } from 'astro/config';

/**
 * A short code that changes whenever a file in this folder does. Browsers keep
 * everything in /assets for a year, so a file that changes needs a new address.
 * @param {string} folder
 */
const version = (folder) => {
  const dir = new URL(`./public/assets/${folder}/`, import.meta.url);
  const hash = createHash('sha256');
  const files = readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile());
  for (const path of files.map((file) => join(file.parentPath, file.name)).sort()) hash.update(basename(path)).update(readFileSync(path));
  return hash.digest('hex').slice(0, 10);
};

const versions = { art: version('art'), cards: version('cards'), film: version('film'), story: version('story'), voice: version('voice') };

/** The stylesheets' pictures carry the same codes as the pages' do (src/data/asset.ts). */
const versionedStyles = {
  name: 'versioned-styles',
  enforce: /** @type {const} */ ('pre'),
  /** @param {string} code @param {string} id */
  transform: (code, id) =>
    /\.css($|\?)/.test(id) ? code.replace(/url\((\/assets\/(art|cards|story)\/[\w/-]+\.\w+)\)/g, (_, path, folder) => `url(${path}?v=${versions[/** @type {keyof typeof versions} */ (folder)]})`) : undefined,
};

// https://astro.build/config
export default defineConfig({
  vite: {
    plugins: [versionedStyles],
    define: {
      __ASSET_VERSIONS__: JSON.stringify(versions),
    },
  },
});
