// Three cards that pair well with a Lord, dealt beside them once they Ascend.
// Choosing one opens it up close, with the reason it belongs there.
import { asset } from '../data/asset';
import { lords } from '../data/lords';
import { pairingCards } from '../data/pairingCards';
import { pairings } from '../data/pairings';
import { $, $$, icon, onBackdrop } from './dom';
import { cue } from './sound';

export function setUpPairings() {
  const hand = $('#hand');
  const reader = $<HTMLDialogElement>('#pairing');
  const picture = $<HTMLImageElement>('#pairingCard');
  let id = '';
  let at = 0;
  const picturePath = (i: number) => asset('cards', `pairings/${pairingCards[pairings[id][i].card].file}.webp`);

  function show(i: number) {
    const three = pairings[id];
    at = (i + three.length) % three.length;
    const { card, why } = three[at];
    const { name, type, text } = pairingCards[card];
    picture.src = picturePath(at);
    picture.alt = `${name}. ${type}. ${text}`;
    $('#pairingName').textContent = name;
    $('#pairingType').textContent = type;
    $('#pairingWhy').textContent = why;
    $('#pairingPlace').textContent = `${at + 1} of ${three.length}`;
  }
  const step = (by: number) => {
    cue('card');
    show(at + by);
  };

  $('#pairingPrevious').onclick = () => step(-1);
  $('#pairingNext').onclick = () => step(1);
  $('.close', reader).onclick = () => reader.close();
  reader.addEventListener('click', (e) => onBackdrop(reader, e) && reader.close());
  reader.addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else return;
    e.preventDefault();
  });
  // Closing puts the focus back where it was; move it to the card that was showing.
  reader.addEventListener('close', () => $$('button', hand)[at]?.focus({ preventScroll: true }));

  return {
    deal(lord: string) {
      id = lord;
      const { name } = lords[id];
      $('#handTitle').textContent = `Pairs well with ${name}`;
      $('#pairingLord').textContent = `Pairs well with ${name}`;
      hand.replaceChildren(
        ...pairings[id].map(({ card }, i) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.setAttribute('aria-haspopup', 'dialog');
          btn.innerHTML = `<img src="${picturePath(i)}" width="480" height="680" alt="${pairingCards[card].name}" decoding="async"><span>${icon('lens')}</span>`;
          btn.onclick = () => {
            cue('card');
            show(i);
            reader.showModal();
            reader.scrollTop = 0;
          };
          return btn;
        }),
      );
    },
    clear() {
      if (reader.open) reader.close();
      hand.replaceChildren();
    },
  };
}
