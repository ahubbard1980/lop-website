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

- `src/pages/`: `/` (the game), `/lore` (The Sixth Volley) and `/rules` (a walkthrough of the first two turns, then the Quickstart).
- `src/layouts/BaseLayout.astro`: the page shell, with title, description, preloads, header and footer.
- `src/components/`: the header, footer and icons, plus the Lore page's paintings, portraits and ornaments.
- `src/data/lords.ts`: the five affinities and the 15 Nexus Lords, with the lore and summaries shown in the gallery.
- `src/data/pairings.ts`: three cards that pair well with each Lord, and why. What's printed on them is in `pairingCards.ts`, copied from the game: don't edit it here.
- `src/scripts/`: `home.ts`, `lore.ts` and `rules.ts`, one per page, and the parts they share. `walkthrough.ts` runs the Rules page's walkthrough. `film.ts` plays the home page's film, `ascension.ts` the full-screen Ascensions, `pairings.ts` the three cards dealt beside them, `inspector.ts` the card up close, and `sound.ts` every sound but the film's.
- `src/living/`: what makes the pictures move. `heroArt.ts` and `heroScenes.ts` move the hero's paintings, `heroAir.ts` draws what drifts in front of them, `card.ts` brings an Ascended card to life, and `cardLight.ts` lights a card's frame. `specs.ts` and `paintingMotion.ts` are copied from the game: don't edit them here.
- `src/walkthrough/`: the walkthrough's lesson (`lesson.ts`) and its cards (`cards.ts`, copied from the game: don't edit it here).
- `scripts/`: tools that make picture files, run by hand. Run `node scripts/make-hero-motion.mjs <lord>` if a hero painting changes, `node scripts/make-card-relief.mjs` if a card frame changes, and `node scripts/sync-living-art.mjs` if the game's living cards change.
- `src/styles/site.css` is on every page; `pages.css` is for Lore and Rules.
- `film/`: how the home page's gameplay film is made. See its README.
- `public/assets/`: fonts (with licences), artwork, cards, the film and the two rules PDFs.

## Keeping it in step with the game

These are copies, and nothing updates them automatically:

- Card images: `public/assets/cards/<lord>.webp` and `<lord>-ascended.webp`.
- Lord summaries: `src/data/lords.ts`.
- The walkthrough on the Rules page: run `node scripts/sync-walkthrough.mjs` after the game's `npm run sync-cards`. It brings over the cards' pictures and text, says which cards have changed, and stops if the lesson no longer adds up or no longer matches the game's tutorial. The two Lords' pictures are the ones in `public/assets/cards/`.
- The cards that pair well with each Lord: run `node scripts/sync-pairings.mjs` after the game's `npm run sync-cards`, and after any change to `src/data/pairings.ts`. It brings over the cards' pictures and text, and says which have changed so their reasons can be read again.
- The film: `public/assets/film/`, filmed from the real game.
- The Nexus Lords' voices: `public/assets/voice/`, from the game. Their captions, loudness and timing are in `src/scripts/sound.ts`.
- The sounds of Ascending: `public/assets/voice/ascend-<affinity>.m4a`, made with ElevenLabs, with the game's own ascend sounds mixed in (all but Divinity).

Browsers keep everything in `/assets` for a year. Paintings in `art/`, cards and film files get a new address when they change, as long as the page uses `asset()` (`src/data/asset.ts`). The stylesheets and the Rules page still use plain addresses: if you replace a picture they use, give it a new file name.

Also:

- "Play the Tutorial" opens the game with `?tutorial`.
- Rules: `src/pages/rules.astro` and the PDFs. The comprehensive rules PDF is also linked from the search in `src/scripts/rules.ts`.

Keep the section ids in `lore.astro` and `rules.astro`. The game links to `/rules`, and other pages may link to a section.
