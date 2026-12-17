// A card up close. The frame is lit by a lamp that follows the pointer
// (living/cardLight.ts), the Ascended side's painting moves, and the Lord's
// whole painting can be opened, zoomed and moved about.
import { asset } from '../data/asset';
import { lords } from '../data/lords';
import { affinityOf, bringToLife } from '../living/card';
import { lightCard, type CardLight } from '../living/cardLight';
import { $, icon } from './dom';

const DRAWN = {
  painting: '<rect x="2" y="4" width="20" height="16" rx="1"/><circle cx="8" cy="9" r="1.6"/><path d="m2 18 5-5 3 3 6-7 6 8"/>',
  minus: '<path d="M4 12h16"/>',
  plus: '<path d="M4 12h16M12 4v16"/>',
  expand: '<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
  shrink: '<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
};
const glyph = (name: keyof typeof DRAWN) =>
  `<svg viewBox="0 0 24 24" class="icon" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">${DRAWN[name]}</svg>`;

const clamp = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

interface Options {
  viewer: HTMLDialogElement;
  panel: HTMLElement;
  openModal: (html: string, mode: string) => void;
  reduced: () => boolean;
  face: (id: string, back: boolean) => string;
  turnOver: (el: HTMLElement, id: string, back: boolean) => void;
  /** Told which side the card shows, so the gallery's shows the same. */
  turned: (back: boolean) => void;
}

export function setUpInspector({ viewer, panel, openModal, reduced, face, turnOver, turned }: Options) {
  return (id: string, startBack: boolean) => {
    let back = startBack;
    const { name, title, lore, ascendedLore, play, payoff } = lords[id];
    const affinity = affinityOf(id);
    openModal(
      `<div class="print-room" style="--accent:${affinity.tint}">
        <div class="print-table"><button id="bigCard" class="card">${face(id, back)}</button></div>
        <div class="print-caption">
          <div class="print-meta">${icon(affinity.id)} ${affinity.title}<i></i><span id="print-side" aria-live="polite"></span></div>
          <h2 id="dialog-title"><em>${name}</em> <span>${title}</span></h2>
          <blockquote id="print-quote"></blockquote>
          <p id="print-summary"></p>
          <div class="print-actions">
            <button id="flipLarge" class="action ghost" type="button">${icon('turn-symbol')}<span>Turn card over</span></button>
            <button id="openPainting" class="link-button" type="button">${glyph('painting')} View artwork</button>
          </div>
          <small>Playtest edition · See the game for current card text.</small>
        </div>
      </div>
      <div class="art-room" hidden>
        <div class="art-screen" tabindex="0" role="region" aria-label="Artwork. Zoom with plus or minus, move it with the arrow keys.">
          <img alt="${name}, ${title}" draggable="false">
        </div>
        <div class="art-tools">
          <button id="returnCard" class="link-button" type="button">${icon('cards')}<span>Card</span></button>
          <button id="lessArt" type="button" aria-label="Zoom out">${glyph('minus')}</button>
          <button id="fitArt" type="button" aria-label="Fit the artwork to the screen">100%</button>
          <button id="moreArt" type="button" aria-label="Zoom in">${glyph('plus')}</button>
          <button id="wideArt" type="button">${glyph('expand')}</button>
          <button id="exitArt" type="button" aria-label="Close">${icon('close')}</button>
        </div>
      </div>`,
      'inspection',
    );
    const card = $<HTMLButtonElement>('#bigCard');
    const table = $('.print-table', panel);
    const done = new AbortController();
    const { signal } = done;

    // --- The card
    let light: CardLight | undefined;
    let sleep = () => {};
    function bring() {
      light?.stop();
      sleep();
      const shown = card.lastElementChild as HTMLElement;
      sleep = back && !reduced() ? bringToLife(shown, id) : () => {};
      light = lightCard(shown, id, back, {
        still: reduced(),
        onLean: (x, y) => {
          card.style.setProperty('--rx', `${x.toFixed(2)}deg`);
          card.style.setProperty('--ry', `${y.toFixed(2)}deg`);
        },
      });
    }
    function describe() {
      const side = back ? 'Ascended' : 'Nexus Lord';
      $('#print-side').textContent = side;
      $('#print-quote').textContent = (back ? ascendedLore : lore).quote;
      $('#print-summary').textContent = back ? payoff : play;
      card.setAttribute('aria-label', `${name}, ${title}, ${side}. Turn card over.`);
    }
    function flip() {
      back = !back;
      turnOver(card, id, back);
      turned(back);
      describe();
      bring();
      light?.flare();
    }
    describe();
    // The dialog has only just opened: measure the card once it's laid out.
    requestAnimationFrame(() => viewer.open && bring());

    let finger: { x: number; y: number } | null = null;
    let moved = false;
    const aim = (e: PointerEvent) => {
      const r = table.getBoundingClientRect();
      light?.point({ x: clamp((e.clientX - r.left) / r.width, -0.1, 1.1), y: clamp((e.clientY - r.top) / r.height, -0.1, 1.1) });
    };
    card.onpointerdown = (e) => {
      if (!e.isPrimary) return;
      finger = { x: e.clientX, y: e.clientY };
      moved = false;
      if (e.pointerType !== 'mouse') card.setPointerCapture(e.pointerId);
    };
    card.onpointermove = (e) => {
      if (!e.isPrimary) return;
      if (finger && Math.hypot(e.clientX - finger.x, e.clientY - finger.y) > 8) moved = true;
      aim(e);
    };
    const letGo = () => {
      finger = null;
      light?.point(null);
    };
    card.onpointerleave = card.onpointercancel = letGo;
    card.onpointerup = (e) => (e.pointerType === 'mouse' ? (finger = null) : letGo());
    card.onclick = (e) => {
      if (!moved || e.detail === 0) flip();
      moved = false;
    };
    $('#flipLarge').onclick = flip;

    // --- The painting
    const room = $('.art-room', panel);
    const screen = $('.art-screen', room);
    const image = $<HTMLImageElement>('img', screen);
    const open = $('#openPainting');
    const toCard = $('#returnCard');
    const wide = $('#wideArt');
    const fit = $('#fitArt');
    const less = $<HTMLButtonElement>('#lessArt');
    const more = $<HTMLButtonElement>('#moreArt');
    let zoom = 1;
    let x = 0;
    let y = 0;
    let drag: { id: number; cx: number; cy: number; x: number; y: number; moved: boolean } | null = null;

    function place() {
      const dx = Math.max(0, (image.clientWidth * zoom - screen.clientWidth) / 2);
      const dy = Math.max(0, (image.clientHeight * zoom - screen.clientHeight) / 2);
      x = clamp(x, -dx, dx);
      y = clamp(y, -dy, dy);
      image.style.transform = `translate3d(${x}px,${y}px,0) scale(${zoom})`;
      screen.classList.toggle('magnified', zoom > 1);
      fit.textContent = `${Math.round(zoom * 100)}%`;
      less.disabled = zoom <= 1;
      more.disabled = zoom >= 4;
    }
    /** Zooms, keeping the spot at px, py (from the middle) where it is. */
    function scale(to: number, px = 0, py = 0) {
      const next = clamp(to, 1, 4);
      x = (x - px) * (next / zoom) + px;
      y = (y - py) * (next / zoom) + py;
      zoom = next;
      place();
    }
    const fromMiddle = (e: MouseEvent): [number, number] => {
      const r = screen.getBoundingClientRect();
      return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
    };
    less.onclick = () => scale(zoom - 0.5);
    more.onclick = () => scale(zoom + 0.5);
    fit.onclick = () => scale(1);
    image.onload = place;
    screen.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || !e.deltaY) return;
        e.preventDefault();
        scale(zoom * Math.exp(-e.deltaY * 0.0016), ...fromMiddle(e));
      },
      { passive: false },
    );
    screen.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      screen.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, cx: e.clientX, cy: e.clientY, x, y, moved: false };
    };
    screen.onpointermove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.cx;
      const dy = e.clientY - drag.cy;
      if (Math.hypot(dx, dy) > 5) drag.moved = true;
      if (!drag.moved || zoom <= 1) return;
      x = drag.x + dx;
      y = drag.y + dy;
      place();
    };
    screen.onpointerup = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved) scale(zoom === 1 ? 2 : 1, ...fromMiddle(e));
      drag = null;
    };
    screen.onlostpointercapture = () => (drag = null);

    const filling = () => document.fullscreenElement === room;
    const leaveFull = () => filling() && document.exitFullscreen().catch(() => {});
    const nameWide = () => {
      wide.setAttribute('aria-label', filling() ? 'Exit fullscreen' : 'Enter fullscreen');
      wide.innerHTML = glyph(filling() ? 'shrink' : 'expand');
    };
    nameWide();
    wide.hidden = !document.fullscreenEnabled || !room.requestFullscreen;
    wide.onclick = async () => {
      if (filling()) return leaveFull();
      try {
        await room.requestFullscreen();
      } catch {
        wide.hidden = true;
        toCard.focus();
      }
    };
    const named = () => {
      viewer.setAttribute('aria-labelledby', 'dialog-title');
      viewer.removeAttribute('aria-label');
    };
    open.onclick = () => {
      viewer.classList.add('art-mode');
      room.hidden = false;
      viewer.setAttribute('aria-label', `${name}, ${title}: artwork`);
      viewer.removeAttribute('aria-labelledby');
      if (!image.hasAttribute('src')) image.src = asset('art', `${id}.webp`);
      scale(1);
      toCard.focus({ preventScroll: true });
    };
    toCard.onclick = () => {
      leaveFull();
      room.hidden = true;
      viewer.classList.remove('art-mode');
      named();
      open.focus({ preventScroll: true });
    };
    $('#exitArt').onclick = () => viewer.close();

    document.addEventListener('fullscreenchange', () => (nameWide(), place()), { signal });
    addEventListener('resize', () => !room.hidden && place(), { signal });
    viewer.addEventListener('cancel', (e) => !room.hidden && (e.preventDefault(), toCard.click()), { signal });
    viewer.addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if (room.hidden) {
          if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !e.repeat) {
            e.preventDefault();
            flip();
          }
          return;
        }
        const moves: Record<string, () => void> = {
          '=': () => scale(zoom + 0.5),
          '+': () => scale(zoom + 0.5),
          '-': () => scale(zoom - 0.5),
          '0': () => scale(1),
          ArrowUp: () => ((y += 48), place()),
          ArrowDown: () => ((y -= 48), place()),
          ArrowLeft: () => ((x += 48), place()),
          ArrowRight: () => ((x -= 48), place()),
        };
        if (!moves[e.key]) return;
        moves[e.key]();
        e.preventDefault();
      },
      { signal },
    );
    viewer.addEventListener(
      'close',
      () => {
        done.abort();
        leaveFull();
        light?.stop();
        sleep();
        viewer.classList.remove('art-mode');
        named();
      },
      { once: true },
    );
  };
}
