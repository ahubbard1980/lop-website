type Folder = 'art' | 'cards' | 'film' | 'story' | 'voice';

/** Set in astro.config.mjs. */
declare const __ASSET_VERSIONS__: Record<Folder, string>;

/** The address of a painting, card image, film file or voice line. It changes when the files do, so nobody is shown an old one. */
export const asset = (folder: Folder, file: string) =>
  `/assets/${folder}/${file}?v=${import.meta.env.DEV ? Date.now() : __ASSET_VERSIONS__[folder]}`;
