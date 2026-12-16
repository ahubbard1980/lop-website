// The sticky section selector shared by Lore and Rules: keeps it on the
// section being read, and jumps to the one chosen.
import { $ } from './dom';

interface Options {
  sections: HTMLElement[];
  /** How far down the screen the sticky bars reach, in px. */
  barsHeight: () => number;
  /** A section was chosen from the selector. */
  onJump: (id: string) => void;
  /** The page moved; `index` is the section being read, `offset` the line it's judged at. */
  onMove: (index: number, offset: number) => void;
}

export const jump = $<HTMLSelectElement>('#jump');

/** Starts following the page; returns a function that re-checks on the next frame. */
export function followSections({ sections, barsHeight, onJump, onMove }: Options): () => void {
  jump.onchange = () => onJump(jump.value);

  function update() {
    const offset = barsHeight() + 45;
    let index = 0;
    for (let i = 1; i < sections.length; i++) if (sections[i].getBoundingClientRect().top <= offset) index = i;
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) index = sections.length - 1;
    if (document.activeElement !== jump) jump.value = sections[index].id;
    onMove(index, offset);
  }

  let task = 0;
  const defer = () => {
    if (task) return;
    task = requestAnimationFrame(() => {
      update();
      task = 0;
    });
  };
  for (const event of ['scroll', 'resize', 'pageshow', 'load']) addEventListener(event, defer, { passive: true });
  jump.onblur = defer;
  document.fonts.ready.then(defer);
  update();
  return defer;
}
