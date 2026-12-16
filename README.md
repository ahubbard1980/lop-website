# Leylines of Power website

The public site at [leylinesofpower.com](https://leylinesofpower.com): the game's introduction, its lore and its rules. The game itself is a separate repo (`LoP-Simulator`) at [play.leylinesofpower.com](https://play.leylinesofpower.com).

The design is the approved v14 prototype. Its copy, artwork and measurements are reproduced as supplied, so check with the owner before changing them.

## Running it

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
```

Every push to the GitHub repo deploys to the live site. See `DEPLOYMENT.md` for the hosting setup.

## Stack

Astro, with no framework and no integrations. Pages are static HTML, and each loads only its own small script.

## Layout

- `src/pages/`: `/` (the game), `/lore` (The Sixth Volley) and `/rules` (the Quickstart).
- `src/layouts/BaseLayout.astro`: the page shell, with title, description, preloads, header and footer.
- `src/components/`: the header, footer and icons, plus the Lore page's paintings, portraits and ornaments.
- `src/data/lords.ts`: the five affinities and the 15 Nexus Lords, with the lore and summaries shown in the gallery.
- `src/scripts/`: `home.ts`, `lore.ts` and `rules.ts`, one per page, and the parts they share. `film.ts` plays the home page's film.
- `src/styles/site.css` is on every page; `pages.css` is for Lore and Rules.
- `film/`: how the home page's gameplay film is made. See its README.
- `public/assets/`: fonts (with licences), artwork, cards, the film and the two rules PDFs.

## Keeping it in step with the game

These are copies, and nothing updates them automatically:

- Card images: `public/assets/cards/<lord>.webp` and `<lord>-ascended.webp`.
- Lord summaries: `src/data/lords.ts`.
- The film: `public/assets/film/`, filmed from the real game.

Browsers keep everything in `/assets` for a year. Cards and film files get a new address when they change (`src/data/asset.ts`), so use `asset()` for them. If you replace any other picture, give it a new file name.

Also:

- "Play the Tutorial" opens the game with `?tutorial`.
- Rules: `src/pages/rules.astro` and the PDFs. The comprehensive rules PDF is also linked from the search in `src/scripts/rules.ts`.

Keep the section ids in `lore.astro` and `rules.astro`. The game links to `/rules`, and other pages may link to a section.
