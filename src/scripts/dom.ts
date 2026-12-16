/** The element a page is known to have; throws if it's missing. */
export function $<T extends Element = HTMLElement>(selector: string, within: ParentNode = document): T {
  const found = within.querySelector<T>(selector);
  if (!found) throw new Error(`Missing ${selector}`);
  return found;
}

export const $$ = <T extends Element = HTMLElement>(selector: string, within: ParentNode = document): T[] =>
  Array.from(within.querySelectorAll<T>(selector));

/** An icon from Symbols.astro, for markup built in a script. */
export const icon = (id: string) => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;

/** Whether a click on an open dialog landed outside it, on its backdrop. */
export function onBackdrop(dialog: HTMLDialogElement, e: MouseEvent): boolean {
  if (e.target !== dialog) return false;
  const b = dialog.getBoundingClientRect();
  return e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom;
}
