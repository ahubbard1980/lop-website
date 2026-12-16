/** Set in astro.config.mjs. */
declare const __ASSET_VERSIONS__: Record<'cards' | 'film', string>;

/** The address of a card image or film file. It changes when the files do, so nobody is shown an old one. */
export const asset = (folder: 'cards' | 'film', file: string) =>
  `/assets/${folder}/${file}?v=${import.meta.env.DEV ? Date.now() : __ASSET_VERSIONS__[folder]}`;
