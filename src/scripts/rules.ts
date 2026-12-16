// The Rules page: the contents list, and search within the Quickstart.
import './menu';
import { $, $$ } from './dom';
import { followSections, jump } from './sections';

const FULL_RULES = '/assets/LoP-Comprehensive-Rules-2.3.pdf';

const sections = $$('.rules-section');
const chapters = $$<HTMLAnchorElement>('#toc a');
/** Below this the contents become a sticky bar under the header (pages.css). */
const stacked = () => innerWidth <= 850;

followSections({
  sections,
  barsHeight: () => $('#header').offsetHeight + (stacked() ? $('.toc').offsetHeight : 0),
  onJump(id) {
    location.hash = id;
    document.getElementById(id)?.scrollIntoView();
  },
  onMove(index) {
    chapters.forEach((a, i) => {
      if (i === index) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  },
});

// --- Search
const box = $<HTMLInputElement>('#search');
const hits = $('#matches');
const status = $('#count');
const clean = (s: string) =>
  s
    .normalize('NFKD')
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9+]+/g, ' ')
    .trim();

const small = matchMedia('(max-width:650px)');
const placeholder = () => (box.placeholder = small.matches ? 'Find a rule' : 'Search the Quickstart');
small.addEventListener('change', placeholder);
placeholder();

interface Row {
  el: HTMLElement;
  text: string;
  /** The terms the row defines. */
  labels: string[];
}
const index = sections.map((section, i) => ({
  section,
  i,
  rows: $$('h2,p,li,tr', section).map((el): Row => ({
    el,
    text: clean(el.innerText),
    labels: $$('strong,td:first-child', el).map((t) => clean(t.innerText)),
  })),
}));

function closeResults() {
  hits.hidden = true;
  status.textContent = '';
}

/** Definitions come before passing mentions in other sections. 0: no match. */
function rank(row: Row, query: string): number {
  if (!query.split(' ').every((word) => row.text.includes(word))) return 0;
  if (row.labels.includes(query)) return 6;
  if (row.el.matches('h2')) return 5;
  if (row.labels.some((label) => label.startsWith(query))) return 4;
  if (row.text.startsWith(query)) return 3;
  return row.text.includes(query) ? 2 : 1;
}

function goTo(section: HTMLElement, row: HTMLElement, hash: string) {
  closeResults();
  box.blur();
  history.replaceState(null, '', hash);
  const target = row.matches('h2') ? section : row;
  target.scrollIntoView({ block: 'start' });
  target.tabIndex = -1;
  target.focus({ preventScroll: true });
  if (stacked()) jump.value = section.id;
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
    target.animate({ backgroundColor: ['#c4933c39', '#c4933c39', 'transparent'] }, { duration: 2500 });
  }
}

function lookup() {
  const query = clean(box.value);
  hits.replaceChildren();
  if (!query) {
    closeResults();
    return;
  }
  // One result per section: its best row.
  const found = index
    .map(({ section, i, rows }) => {
      let best: Row | undefined;
      let score = 0;
      for (const row of rows) {
        const value = rank(row, query);
        if (value > score) {
          score = value;
          best = row;
        }
      }
      return { section, i, best, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  for (const { section, i, best } of found) {
    const a = document.createElement('a');
    a.href = '#' + section.id;
    a.textContent = (chapters[i].textContent ?? '').replace(/^\d+/, (n) => n + '　');
    a.onclick = (e) => {
      e.preventDefault();
      goTo(section, best!.el, a.hash);
    };
    hits.append(a);
  }
  const count = found.length;
  const message = count
    ? `${count} matching ${count === 1 ? 'section' : 'sections'}`
    : 'No match in the Quickstart. Try the comprehensive rules PDF.';
  if (!count) {
    const more = document.createElement('a');
    more.textContent = message;
    more.href = FULL_RULES;
    more.target = '_blank';
    more.rel = 'noopener';
    hits.append(more);
  }
  status.textContent = message;
  hits.hidden = false;
  hits.scrollTop = 0;
}

box.oninput = box.onfocus = lookup;
box.onkeydown = (e) => {
  if (hits.hidden) return;
  const first = hits.firstElementChild as HTMLElement | null;
  if (e.key === 'Enter') {
    e.preventDefault();
    first?.click();
  }
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    first?.focus();
  }
};
hits.onkeydown = (e) => {
  const at = e.target as HTMLElement;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    (at.nextElementSibling as HTMLElement | null)?.focus();
  }
  if (e.key === 'ArrowUp') {
    e.preventDefault();
    ((at.previousElementSibling as HTMLElement | null) ?? box).focus();
  }
};
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !hits.hidden) {
    if (hits.contains(document.activeElement)) box.focus();
    closeResults();
  }
});
for (const action of ['click', 'focusin']) {
  document.addEventListener(action, (e) => {
    if (!(e.target as Element).closest('.search-block')) closeResults();
  });
}
