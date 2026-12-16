// The Lore page: the reader's controls, the illustration viewer, and the
// Nexus Lord cards behind the portraits beside the prose.
import './menu';
import { $, $$, icon, onBackdrop } from './dom';
import { followSections, jump } from './sections';

const story = $('#story');
const progress = $('.binding i');

const updateSoon = followSections({
  sections: $$('.passage'),
  barsHeight: () => $('#header').offsetHeight + $('.reader-tools').offsetHeight,
  onJump(id) {
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    document.getElementById(id)?.scrollIntoView();
    jump.blur();
  },
  onMove(_, offset) {
    const bounds = story.getBoundingClientRect();
    const read = (offset - bounds.top) / Math.max(1, bounds.height - innerHeight + offset);
    progress.style.transform = `scaleX(${Math.max(0, Math.min(1, read))})`;
  },
});

// --- Type size: two steps down to four up, keeping the reader's place
const smaller = $<HTMLButtonElement>('#smaller');
const bigger = $<HTMLButtonElement>('#bigger');
const MIN = -2;
const MAX = 4;
let size = 0;

function setType(delta: number) {
  const reading = $$('.passage>*:not(.pause)').find((el) => el.getBoundingClientRect().bottom > $('#header').offsetHeight + 65);
  const top = reading?.getBoundingClientRect().top ?? 0;
  const inText = story.getBoundingClientRect().top < 100;
  size = Math.max(MIN, Math.min(MAX, size + delta));
  story.style.setProperty('--extra', size * 1.5 + 'px');
  smaller.disabled = size === MIN;
  bigger.disabled = size === MAX;
  if (reading && inText) {
    window.scrollTo({ top: reading.getBoundingClientRect().top + scrollY - top, behavior: 'instant' });
  }
  updateSoon();
}
bigger.onclick = () => setType(1);
smaller.onclick = () => setType(-1);

// --- Parchment or dark
const paper = $('#paper');
paper.onclick = () => paper.setAttribute('aria-pressed', String(document.body.classList.toggle('paper')));

// --- Dialogs
function makeDialog(name: string, label: string, content: string): HTMLDialogElement {
  const dialog = document.createElement('dialog');
  dialog.className = name;
  dialog.setAttribute('aria-label', label);
  dialog.innerHTML = `<button class="close" aria-label="Close ${label}">${icon('close')}</button>${content}`;
  document.body.append(dialog);
  $('.close', dialog).onclick = () => dialog.close();
  dialog.addEventListener('click', (e) => {
    if (onBackdrop(dialog, e)) dialog.close();
  });
  dialog.onclose = () => document.body.classList.remove('locked');
  return dialog;
}
function show(dialog: HTMLDialogElement) {
  dialog.showModal();
  document.body.classList.add('locked');
}

// --- Paintings. The viewer reads them from the page, so order and captions stay in sync.
const plates = $$('.painting');

// Opened by a link to a painting: a font arriving late can move it by several
// lines on phones, so go to it again once they're in, unless the reader has moved.
const linked = plates.find((plate) => '#' + plate.id === location.hash);
if (linked) {
  const pending = new AbortController();
  for (const event of ['pointerdown', 'wheel', 'keydown', 'touchstart']) {
    addEventListener(event, () => pending.abort(), { passive: true, signal: pending.signal });
  }
  addEventListener(
    'load',
    async () => {
      await document.fonts.ready;
      if (!pending.signal.aborted && location.hash === '#' + linked.id) {
        linked.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      pending.abort();
    },
    { once: true },
  );
}

const viewer = makeDialog(
  'plate',
  'story illustration',
  `<img class="full-plate" alt=""><div class="plate-controls"><button class="prev-plate" aria-label="Previous illustration">${icon('down')}</button><div class="folio-name" aria-live="polite"></div><button class="next-plate" aria-label="Next illustration">${icon('down')}</button></div>`,
);
const full = $<HTMLImageElement>('.full-plate', viewer);
let index = 0;

function turnTo(i: number) {
  index = (i + plates.length) % plates.length;
  const source = $<HTMLImageElement>('img', plates[index]);
  full.src = source.src;
  full.alt = source.alt;
  $('.folio-name', viewer).innerHTML = $('figcaption', plates[index]).innerHTML;
}
full.onclick = () => viewer.close();
$('.prev-plate', viewer).onclick = () => turnTo(index - 1);
$('.next-plate', viewer).onclick = () => turnTo(index + 1);
viewer.onkeydown = (e) => {
  if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
  e.preventDefault();
  turnTo(index + (e.key === 'ArrowRight' ? 1 : -1));
};
plates.forEach((plate, i) => {
  const img = $<HTMLImageElement>('img', plate);
  const open = document.createElement('button');
  open.setAttribute('aria-label', 'Enlarge illustration. ' + img.alt);
  open.setAttribute('aria-haspopup', 'dialog');
  open.innerHTML = `<span class="loupe" aria-hidden="true">${icon('lens')}</span>`;
  img.replaceWith(open);
  open.prepend(img);
  open.onclick = () => {
    turnTo(i);
    show(viewer);
  };
});

// --- Nexus Lord cards, from the same two files as the home page's gallery
const folio = makeDialog(
  'folio',
  'Nexus Lord card',
  `<div class="folio-content"><span>Nexus Lord</span><h2 id="card-name"></h2><img class="card-view" alt=""><button class="link-button flip">${icon('turn-symbol')}<span aria-live="polite"></span></button></div>`,
);
folio.setAttribute('aria-labelledby', 'card-name');
const card = $<HTMLImageElement>('.card-view', folio);
const flip = $('.flip', folio);

$$<HTMLAnchorElement>('.cameo').forEach((link) => {
  link.setAttribute('aria-haspopup', 'dialog');
  link.onclick = (e) => {
    // Let a new tab or window open the card itself.
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const name = $('strong', link).textContent + ', ' + $('small', link).textContent;
    $('h2', folio).textContent = name;
    const turn = (ascended: boolean) => {
      card.src = link.href.replace(/\.webp(?=\?|$)/, ascended ? '-ascended.webp' : '.webp');
      card.alt = name + (ascended ? ', Ascended card' : ', front of card');
      $('span', flip).textContent = ascended ? 'View front' : 'View Ascended side';
      flip.onclick = () => turn(!ascended);
    };
    turn(false);
    show(folio);
  };
});
