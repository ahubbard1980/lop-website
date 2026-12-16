// The phone menu in the header, on every page.
import { $ } from './dom';

const button = $('#menu');
const nav = $('#nav');

function menu(open: boolean) {
  button.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}

button.onclick = () => menu(!nav.classList.contains('open'));
document.addEventListener('click', (e) => {
  if (!(e.target as Element).closest('#menu')) menu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    button.focus();
  }
});
