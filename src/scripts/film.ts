// "Witness the Ascension": the gameplay film on the home page. It loads as the
// visitor gets near and plays when it comes into view. At the end it settles on
// Seris: the copy appears, and a second, silent video takes over from the last
// frame and loops for as long as the visitor stays, while the film's own music
// plays out underneath. Without JavaScript, with reduced motion or on a data
// saver, the section is a still of Seris and the copy.
import { $ } from './dom';

/** Seconds into the film when it settles on Seris and the copy appears. */
const SETTLED = 27.1;
/** Where the film's picture ends and the loop carries on from it. The film's sound runs past this. */
const RESTING = 30;
/** When to start fetching the loop, so that it's ready in time. */
const FETCH_LOOP = 15;
/** What Seris says, and when: shown on screen, as the film starts muted. */
const LINES: [from: number, to: number, text: string][] = [
  [12.3, 14.65, 'You who fell at Evershine…'],
  [14.95, 16.4, 'Breathe.'],
];

interface SiteSound {
  /** Has the visitor turned the site's sound on? */
  on: () => boolean;
  /** Silences the site's music while the film can be heard. */
  hushMusic: (quiet: boolean) => void;
}

export function setUpFilm(site: SiteSound) {
  const section = $('#how');
  const stage = $('.film', section);
  const video = $<HTMLVideoElement>('video', stage);
  const loop = $<HTMLVideoElement>('.film-loop', stage);
  const line = $('.film-line', stage);
  const sound = $<HTMLButtonElement>('.film-sound', stage);
  const toggle = $<HTMLButtonElement>('.film-toggle', stage);
  const skip = $<HTMLButtonElement>('.film-skip', stage);

  const tall = matchMedia('(max-aspect-ratio: 1/1)');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;

  /** still: the poster only. waiting: about to play. settled: the copy is up. */
  let state: 'still' | 'waiting' | 'playing' | 'settled' = calm.matches || saver ? 'still' : 'waiting';
  let inView = false;
  /** The visitor pressed Pause, so scrolling back doesn't start it again. */
  let held = false;
  /** The visitor chose the film's sound themselves; until then it follows the site's. */
  let chosen = false;
  /** The loop has taken over the picture. */
  let resting = false;
  /** The film's sound has played out too. */
  let finished = false;

  const use = (player: HTMLVideoElement, name: string) => {
    const src = `/assets/film/${name}-${tall.matches ? 'tall' : 'wide'}.mp4`;
    if (player.getAttribute('src') !== src) player.src = src;
  };
  const fetchLoop = () => {
    loop.preload = 'auto';
    use(loop, 'ascension-loop');
  };
  const running = () => !video.paused || !loop.paused;

  function show() {
    section.dataset.film = state;
    const playing = running();
    toggle.dataset.icon = playing ? 'pause' : 'play';
    $('span', toggle).textContent = playing ? 'Pause' : state === 'still' ? 'Play film' : 'Play';
    sound.setAttribute('aria-pressed', String(!video.muted));
    $('span:last-child', sound).textContent = video.muted ? 'Sound off' : 'Sound on';
    skip.hidden = state === 'still' || state === 'waiting';
    skip.textContent = state === 'settled' ? 'Replay' : 'Skip';
    site.hushMusic(!video.muted && !video.paused);
  }

  /** The picture passes to the loop, which starts on the very next frame. */
  async function rest() {
    resting = true;
    fetchLoop();
    await loop.play().catch(() => {});
    // Until it has a frame to show, the film holds its last one underneath.
    if (resting && !loop.paused) loop.classList.add('on');
    show();
  }
  function leaveRest() {
    resting = finished = false;
    loop.pause();
    loop.classList.remove('on');
    if (loop.hasAttribute('src')) loop.currentTime = 0;
  }

  async function play() {
    if (resting) rest();
    if (finished) return;
    use(video, 'ascension');
    if (state !== 'settled') state = 'playing';
    if (!chosen) video.muted = !site.on();
    try {
      await video.play();
    } catch (e) {
      // Pausing before it got going isn't a failure; a browser refusing sound is.
      if ((e as Error).name === 'NotAllowedError') {
        video.muted = true;
        await video.play().catch(() => (state = 'still'));
      }
    }
    show();
  }
  function pause() {
    video.pause();
    loop.pause();
  }
  function replay() {
    leaveRest();
    held = false;
    video.currentTime = 0;
    state = 'playing';
    play();
  }

  toggle.onclick = () => {
    held = running();
    if (held) pause();
    else play();
  };
  sound.onclick = () => {
    chosen = true;
    video.muted = !video.muted;
    // Turning the sound on once it's over is asking to hear it.
    if (!video.muted && (finished || state === 'still')) replay();
    else show();
  };
  skip.onclick = () => {
    if (state === 'settled') return replay();
    fetchLoop();
    video.currentTime = SETTLED;
    if (video.paused) {
      held = false;
      play();
    }
  };

  /** timeupdate only comes a few times a second: too coarse to change pictures on. */
  let watching = false;
  function watch() {
    watching = !resting && !video.paused;
    if (!watching) return;
    if (video.currentTime >= RESTING - 1 / 120) {
      watching = false;
      rest();
    } else requestAnimationFrame(watch);
  }
  video.addEventListener('timeupdate', () => {
    const t = video.currentTime;
    const said = LINES.find(([from, to]) => t >= from && t < to);
    if (said) line.textContent = said[2];
    line.classList.toggle('spoken', !!said);
    if (t >= FETCH_LOOP && !loop.hasAttribute('src')) fetchLoop();
    if (t >= RESTING - 1 && !watching) watch();
    if (state === 'playing' && t >= SETTLED) {
      state = 'settled';
      show();
    }
  });
  video.addEventListener('ended', () => {
    finished = true;
    if (!resting) rest();
  });
  for (const event of ['play', 'pause', 'ended', 'volumechange']) video.addEventListener(event, show);
  for (const event of ['play', 'pause']) loop.addEventListener(event, show);
  video.addEventListener('error', () => {
    leaveRest();
    state = 'still';
    show();
  });

  // Turning a phone swaps to the other cut, from the same moment.
  tall.addEventListener('change', () => {
    if (!video.hasAttribute('src')) return;
    const { currentTime } = video;
    const playing = running();
    if (loop.hasAttribute('src')) {
      loop.classList.remove('on');
      fetchLoop();
    }
    if (!finished) {
      use(video, 'ascension');
      video.currentTime = currentTime;
    } else if (!playing) use(video, 'ascension');
    if (playing) play();
  });

  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    if (state === 'waiting') use(video, 'ascension');
  }, { rootMargin: '900px 0px' }).observe(stage);

  const resume = () => {
    if (inView && !held && !document.hidden && state !== 'still') play();
  };
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    if (inView) resume();
    else pause();
  }, { threshold: 0.45 }).observe(stage);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else resume();
  });

  show();
}
