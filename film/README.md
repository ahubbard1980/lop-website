# The home page's film

"Witness the Ascension" is real gameplay filmed from the game, with the paintings in `art/` between the shots. The battlefield painting under the cards, the lighting and the energy are added on top.

Everything here runs in an installed Chrome, with no other tools. Run the commands from this folder.

1. **Film the game.** Start the game's dev server (`LoP-Simulator`, port 5173), then `node shoot.mjs armies,clash,strike,gather,ascend,rise,charge 9500`. The moves are in `shots.mjs`, and the starting boards in `stage.js`. It films at 67.5 frames a second, so that the slowed film still has a new picture every frame. This writes about 3 GB of frames to `plates/`, which git ignores.
2. **Copy the sounds** into `audio/`, from the game's `public/audio`: the files named in `sound.js`.
3. **Copy the living paintings** of Seris and Valthorian for the opening, if they or their motion on the home page have changed: `node living.mjs`. The paintings themselves (`seris`, `valthorian`, `siege`, `resurrection`) are copies of the ones in `public/assets/art` and `public/assets/story`: if one is repainted there, copy it to `art/` and render the film again.
4. **Look at stills** while changing `film.js` (the cut, cameras and light): `node look.mjs 2.8,15.6,20.6 stills.jpg 1920 1080 3 600`.
5. **Render** the film and its closing loop, in both shapes: a few minutes in all. Use the hardware encoder: the software one leaves visible blocks in the dark scenes.
   - `node render.mjs wide.mp4 1920 1080 5200000 h264 prefer-hardware`
   - `node render.mjs tall.mp4 864 1080 2800000 h264 prefer-hardware`
   - `node render.mjs loop-wide.mp4 1920 1080 2600000 h264 prefer-hardware 0 loop`
   - `node render.mjs loop-tall.mp4 864 1080 1600000 h264 prefer-hardware 0 loop`
6. **Install them**: copy them to `public/assets/film/` as `ascension-wide.mp4`, `ascension-tall.mp4`, `ascension-loop-wide.mp4` and `ascension-loop-tall.mp4`, then run `node poster.mjs` for the still frames.

The cards that fly, strike, wither and burn are pictures of the real ones, in `cards/`. If a card changes, take them again with `node cards.mjs 9500`. `art/divine-call-mask.png` says which parts of the closing painting move, and `art/divine-call-hold.png` which stay solid: her armour, legs and arms (`node mask.mjs` draws both).

Seris steps out of her own card because the card and the closing painting are the same picture. `node matte.mjs` cuts her out of the painting, and `node layers.mjs` lines the card up with it and marks what is frame and what is sword and shield. It works from two exports of the card, `lord-armed.png` (the real one) and `lord-open.png` (the same frame without the weapons). If it prints different numbers for `card -> painting`, copy them to `REG` in `film.js`.

To change only the sound, such as `LEVEL` in `sound.js`, there is no need to draw it all again: `node sound.mjs wide.mp4 wide.pack` and `node sound.mjs tall.mp4 tall.pack` put a new mix on the last render, in seconds. Keep it quiet: the game itself plays at 4.5% volume.

`film.js` and `sound.js` are timed to the cut, and `time.js` sets how slowly it plays: `PACE` is the one place to change the speed. Music keeps its own speed, so `sound.js` lines its peaks up with the picture. The opening (Evershine, the two Nexus Lords, then the table) comes before the cut's own clock, at times from `-INTRO` to 0. If you change the pace by much, film the game again at 60 times the new pace (`shoot.mjs`, and `PFPS` in `film.js`).

The film's picture ends at `END`, its sound runs on to the end of the music, and the loop is the next `LOOP` seconds, ending where it began. If the timing changes, update `SETTLED`, `RESTING`, `FETCH_LOOP` and `LINES` (in film time) in `src/scripts/film.ts`.
