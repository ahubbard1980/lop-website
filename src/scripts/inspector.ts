// A card up close. The frame is lit by a lamp that follows the pointer
// (living/cardLight.ts), and the Ascended side's painting moves.
import { lords } from '../data/lords';
import { affinityOf, bringToLife } from '../living/card';
import { lightCard, type CardLight } from '../living/cardLight';
import { $, icon } from './dom';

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
          </div>
          <small>Playtest edition · See the game for current card text.</small>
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

    viewer.addEventListener(
      'keydown',
      (e) => {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.repeat) return;
        e.preventDefault();
        flip();
      },
      { signal },
    );
    viewer.addEventListener(
      'close',
      () => {
        done.abort();
        light?.stop();
        sleep();
      },
      { once: true },
    );
  };
}
