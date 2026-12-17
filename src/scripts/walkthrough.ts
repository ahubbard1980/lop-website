// The Rules page's walkthrough: deals the table for each step of the lesson in
// src/walkthrough/lesson.ts, and opens its cards up close.
import { asset } from '../data/asset';
import { CARDS, LORDS } from '../walkthrough/cards';
import { FLASHES, PIECES, READING, STEPS, STRIKE, abilities, field, hand, hint, khazHand, lords, type Face, type LordId, type PieceId } from '../walkthrough/lesson';
import { $, $$, onBackdrop } from './dom';

const root = $('.ot-match');
const board = $('.ot-board', root);
const next = $<HTMLButtonElement>('.ot-do', root);
const play = $('.ot-play', root);
const back = $<HTMLButtonElement>('[data-prev]', root);
const restart = $<HTMLButtonElement>('[data-reset]', root);
const rule = $<HTMLAnchorElement>('[data-rule]', root);
const line = $<HTMLButtonElement>('.ot-line button', root);
const pop = $('.ot-pop', root);
const lordCards = $$<HTMLButtonElement>('[data-lord]', root);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

const isLord = (id: string): id is LordId => id in LORDS;
const nameOf = (id: PieceId | LordId): string => (isLord(id) ? LORDS[id] : CARDS[PIECES[id]]).name;
const shortName = (id: LordId) => LORDS[id].name.split(',')[0];
const picture = (id: PieceId) => asset('cards', `walkthrough/${PIECES[id]}.webp`);
const newButton = () => Object.assign(document.createElement('button'), { type: 'button' as const });

let current = 0;

const marks = STEPS.map((step, i) => {
  const button = newButton();
  button.title = `Step ${i + 1} · ${step.title}`;
  button.setAttribute('aria-label', button.title);
  button.onclick = () => go(i);
  $('.ot-steps', root).append(button);
  return button;
});

const pieces = (Object.keys(PIECES) as PieceId[]).map((id) => {
  const el = document.createElement('div');
  const face = Object.assign(document.createElement('img'), { src: picture(id), alt: '', draggable: false });
  const stats = document.createElement('span');
  stats.className = 'ot-badge';
  el.append(face, stats);
  $('.ot-pieces', root).append(el);
  return { id, el, stats };
});

const khazCards = Array.from({ length: 7 }, () => {
  const el = document.createElement('i');
  $('.ot-rival-hand', root).append(el);
  return el;
});

// --- The table

function placeLords(i: number) {
  const { glow, reads, rule: about } = STEPS[i];
  const state = lords(i);
  for (const button of lordCards) {
    const id = button.dataset.lord as LordId;
    const lord = button.closest<HTMLElement>('.ot-lord')!;
    const { life, focus, counters } = state[id];
    for (const [name, value] of [[`${id}Life`, life], [`${id}Focus`, focus]] as const) {
      const stat = $(`[data-stat=${name}]`, lord);
      stat.textContent = String(value);
      stat.parentElement!.classList.toggle('ot-shine', glow === name);
    }
    const progress = $('.ot-progress', lord);
    $('strong', progress).textContent = `${counters} / ${LORDS[id].ascension}`;
    progress.classList.toggle('ot-earned', counters > 0);
    // Lit while the step is about what's printed on their card.
    lord.classList.toggle('ot-source', reads === id && about[0] === 'lord');
    lord.classList.toggle('ot-hit', glow === `${id}Life`);
  }
}

/** Where a card in your hand is held: fanned out, or lifted if it's the one to play. */
function inHand(i: number, index: number, count: number, lifted: boolean) {
  const offset = index - (count - 1) / 2;
  if (i === 0) return { x: 50 + offset * 15.35, y: 49 + offset * offset * 0.72, width: 16.05, angle: offset * 4 };
  if (lifted) return { x: ({ 1: 44, 2: 49, 6: 81, 8: 85 } as Record<number, number>)[i], y: 84, width: 14, angle: 0 };
  return { x: 59 + offset * 9, y: 98 + offset * offset * 0.45, width: 13.9, angle: offset * 4.7 };
}

function deal(i: number) {
  const step = STEPS[i];
  const table = field(i);
  const held = hand(i);

  const count = khazHand(i);
  khazCards.forEach((card, n) => {
    const r = n - (count - 1) / 2;
    card.hidden = n >= count;
    card.style.transform = `translateX(${r * 62}%) translateY(${-r * r * 1.25}%) rotate(${-r * 6}deg)`;
  });

  for (const { id, el, stats } of pieces) {
    const place = table[id];
    const index = held.indexOf(id);
    const target = step.target === id;
    const lit = target || !!step.also?.includes(id);
    el.hidden = !place && index < 0;
    const { x, y, width, angle } = place ? { ...place, width: 11.15, angle: place.exhausted ? 90 : 0 } : inHand(i, index, held.length, target);
    if (!el.hidden) {
      Object.assign(el.style, { left: `${x}%`, top: `${y}%`, width: `${width}%`, zIndex: place ? 5 : target ? 20 : index + 7 });
      el.style.setProperty('--angle', `${angle}deg`);
    }
    el.className = 'ot-card';
    el.classList.toggle('ot-tired', !!place?.exhausted);
    el.classList.toggle('ot-target', target);
    el.classList.toggle('ot-highlight', lit);
    el.classList.toggle('ot-hand', !place);
    el.classList.toggle('ot-boost', i >= STRIKE && id === 'acolyte');
    stats.textContent = place?.stats ?? '';
    el.title = nameOf(id) + (place ? (place.exhausted ? ' · Exhausted' : ' · Ready') : '') + (lit ? ` · ${step.action}` : '');
    // A second way to do what the button does, for the pointer only: the cards
    // are hidden from screen readers and the keyboard, which have the button.
    el.onclick = lit || (i === 0 && index >= 0) ? () => go(i + 1, true) : null;
  }

  const zone = $('.ot-zone', root);
  zone.hidden = !step.zone;
  if (step.zone) zone.style.left = `${step.zone}%`;
  placeLords(i);

  $('span', line).textContent = step.caption;
  if (step.reads) {
    line.title = `Inspect ${isLord(step.reads) ? shortName(step.reads) : nameOf(step.reads)}`;
    line.setAttribute('aria-label', `${step.caption}. ${line.title}`);
  }
  $('.ot-legend', root).hidden = i !== 0;
  $('.ot-effect', root).hidden = i !== STRIKE;
  board.classList.toggle('ot-dealt', i === 0);

  const onField = (Object.keys(table) as PieceId[]).map((id) => {
    const { stats, exhausted } = table[id]!;
    return `, ${nameOf(id)}${stats ? ` ${stats}` : ''} ${exhausted ? 'exhausted' : 'ready'}`;
  });
  $('[data-position]', root).textContent = `On the field. Khaz and Curasais${onField.join('')}. In your hand. ${held.map(nameOf).join(', ')}.`;
  $('[data-extra]', root).textContent = i >= STRIKE ? `Curasais has 1 of ${LORDS.curasais.ascension} Ascension counters for summoning a Knight.` : '';
}

function go(i: number, moveFocus = false) {
  if (i < 0 || i >= STEPS.length) return;
  const step = STEPS[i];
  const changed = i !== current;
  const forward = i === current + 1;
  const wentBack = document.activeElement === back;
  current = i;
  resume.remove();
  root.dataset.step = String(i);
  $('[data-count]', root).textContent = `${i + 1} / ${STEPS.length}`;
  marks.forEach((mark, n) => {
    mark.classList.toggle('ot-done', n < i);
    if (n === i) mark.setAttribute('aria-current', 'step');
    else mark.removeAttribute('aria-current');
    mark.tabIndex = n === i ? 0 : -1;
  });
  $('.ot-phase', root).textContent = step.phase;
  $('.ot-copy h2', root).textContent = step.title;
  $('.ot-body', root).innerHTML = `<p>${step.text}</p><p>${step.note}</p>`;
  rule.href = `#${step.rule[0]}`;
  rule.textContent = step.rule[1];
  back.disabled = restart.disabled = i === 0;
  next.hidden = !step.action;
  next.textContent = step.action ?? '';
  play.hidden = !!step.action;
  deal(i);

  pop.hidden = true;
  for (const animation of pop.getAnimations()) animation.cancel();
  if (changed && !reduced.matches) {
    if (forward && FLASHES[i]) {
      pop.hidden = false;
      pop.textContent = FLASHES[i];
      pop.animate(
        [{ opacity: 0, transform: 'translate(-50%,10%)' }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.73 }, { opacity: 0, transform: 'translate(-50%,-70%)' }],
        { duration: 1280, easing: 'ease-out' },
      ).onfinish = () => (pop.hidden = true);
    }
    $('.ot-copy', root).animate([{ opacity: 0.35, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 260 });
  }
  if (moveFocus || (i === 0 && wentBack)) (step.action ? next : play).focus({ preventScroll: true });
}

// --- A card up close

const reader = $<HTMLDialogElement>('.ot-reader', root);
const mark = $('.ot-mark', reader);
const brief = $('.ot-brief', reader);
const live = $('.ot-live', reader);
const list = $('.ot-abilities', reader);
const faces = $('.ot-faces', reader);
const print = $<HTMLImageElement>('.ot-print img', reader);

function showFace(id: LordId, face: Face) {
  const notice = hint(id, current);
  const state = lords(current)[id];
  const needed = LORDS[id].ascension;
  print.src = asset('cards', `${id}${face === 'back' ? '-ascended' : ''}.webp`);
  print.alt = LORDS[id].name + (face === 'back' ? ', Ascended preview' : ', front face');
  live.textContent = `${state.life} Life   ·   ${state.focus} Focus   ·   ${state.counters}/${needed} Ascension`;
  brief.textContent = face === 'back' ? `Preview only. ${shortName(id)} needs ${needed} counters to Ascend.` : notice.text;
  for (const button of $$('button', faces)) {
    button.setAttribute('aria-pressed', String(button.dataset.face === face));
    button.onclick = () => showFace(id, button.dataset.face as Face);
  }

  const point = (panel: number | null, [left, top, width, height]: readonly number[]) => {
    Object.assign(mark.style, { left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` });
    mark.hidden = false;
    $$('button', list).forEach((button, n) => button.setAttribute('aria-pressed', String(n === panel)));
  };
  const rows = abilities(id, face);
  list.replaceChildren(
    ...rows.map(({ label, text, box }, n) => {
      const button = newButton();
      button.append(Object.assign(document.createElement('strong'), { textContent: label }), text);
      button.onclick = () => {
        point(n, box);
        // On a phone the card may have scrolled away above its abilities.
        if (print.getBoundingClientRect().top < reader.getBoundingClientRect().top + 45) reader.scrollTo({ top: 0, behavior: reduced.matches ? 'instant' : 'smooth' });
      };
      return button;
    }),
  );
  if (face === 'back') point(0, rows[0].box);
  else point(notice.panel, notice.box);
}

function openCard(id: PieceId | LordId) {
  const lord = isLord(id);
  reader.classList.toggle('ot-lord-reader', lord);
  $('h3', reader).textContent = nameOf(id);
  faces.hidden = live.hidden = list.hidden = !lord;
  if (lord) showFace(id, 'front');
  else {
    mark.hidden = true;
    print.src = picture(id);
    print.alt = nameOf(id);
    brief.textContent = READING[id] ?? '';
  }
  reader.showModal();
  reader.scrollTop = 0;
}

for (const button of lordCards) button.onclick = () => openCard(button.dataset.lord as LordId);
line.onclick = () => {
  const { reads } = STEPS[current];
  if (reads) openCard(reads);
};
$('.ot-reader-head button', reader).onclick = () => reader.close();
reader.onclick = (e) => {
  if (onBackdrop(reader, e)) reader.close();
};

// --- To the rules and back

/** Left beside the section a step links to. */
const resume = Object.assign(document.createElement('a'), { className: 'ot-resume', href: '#walkthrough' });
resume.onclick = (e) => {
  // Following the link itself would take the focus away again.
  e.preventDefault();
  history.pushState(null, '', resume.hash);
  $(resume.hash).scrollIntoView();
  (next.hidden ? play : next).focus({ preventScroll: true });
};
rule.onclick = (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  resume.textContent = `Resume the walkthrough · Step ${current + 1}`;
  $(`#${STEPS[current].rule[0]} h2`).after(resume);
};

back.onclick = () => go(current - 1, current === 1);
restart.onclick = () => go(0, true);
next.onclick = () => go(current + 1, true);
root.addEventListener('keydown', (e) => {
  if (reader.open || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const onMarks = !!(e.target as Element).closest('.ot-steps');
  const keys: Record<string, number> = { ArrowLeft: current - 1, ArrowRight: current + 1 };
  if (onMarks) Object.assign(keys, { Home: 0, End: STEPS.length - 1 });
  const to = keys[e.key];
  if (to === undefined) return;
  e.preventDefault();
  go(to, !onMarks);
  if (onMarks) marks[current].focus({ preventScroll: true });
});

go(0);
root.hidden = false;
