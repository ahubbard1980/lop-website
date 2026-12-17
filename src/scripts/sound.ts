// The home page's sound. Chimes on the cards and hero are off until the visitor
// turns them on. A film or an Ascension, which they choose to watch, plays
// aloud unless they've turned sound off.
import { asset } from '../data/asset';
import { affinityOf } from '../living/card';

/**
 * Everything plays at the game's own quiet level (GAME_VOLUME there), and each
 * Lord's line at the loudness the game gives it (ASCEND_VOICES there), with any
 * silence before it skipped.
 */
const GAME_VOLUME = 0.045;
const VOICES: Record<string, { gain: number; from?: number }> = {
  lorian: { gain: 4.6 },
  seralyth: { gain: 3.4 },
  elowen: { gain: 2.6 },
  fraela: { gain: 3 },
  seris: { gain: 3.9 },
  maerion: { gain: 2.9 },
  valthorian: { gain: 4 },
  mirexa: { gain: 3.4 },
  aelorian: { gain: 3.3 },
  ragnar: { gain: 3.8 },
  curasais: { gain: 2.6 },
  khaz: { gain: 4.4 },
  xalith: { gain: 5.3 },
  drazhul: { gain: 11.5 },
  vekk: { gain: 9, from: 0.6 },
};
/** What each Lord says as they Ascend, as recorded. */
export const ASCENSION_LINES: Record<string, string> = {
  seris: 'You who fell at Evershine… breathe.',
  curasais: 'Knights of Lumoria! Stand as Aureth stood!',
  maerion: 'Even the Dustrealm answers to this court.',
  valthorian: 'You swore to follow Gabriel. Look where he stands.',
  mirexa: 'All those hearts… and only one pulse.',
  khaz: 'Every grave within earshot… on your feet!',
  seralyth: 'Step out of the ice. Take their places.',
  lorian: 'Oh, that’s new. The Codex is quoting me.',
  aelorian: 'Silverdawn! Close ranks behind them!',
  elowen: 'Up, my loves. Let them hear a forest walk.',
  fraela: 'I kept a strand from everyone we lost. Now pull with me.',
  ragnar: 'Highfang! Howl till our ancestors answer!',
  xalith: 'Hold still. We’ve finally agreed on what to make of you.',
  drazhul: 'You took the breath from my brood. Let me give it back.',
  // He makes no words, only the noises from the game. This is what he means by them, as in the gallery.
  vekk: 'Now I can see you.',
};
/**
 * The sound of Ascending, one for each affinity (ascend-*.m4a), all in the same
 * three beats and equally loud: it gathers as the card lifts, strikes as the card
 * comes edge-on (TURNS_AT in ascension.ts), then opens out, dipping while the Lord
 * speaks. Divinity is light, a golden bell and a choir; Arcane, ice; Primal, a
 * beast and splitting wood; Corruption, a heartbeat; Chaos, reality tearing. All
 * but Divinity end in the game's own sound for the affinity (ASCEND_AMBIENCE there).
 */
const ascendSound = (id: string) => `ascend-${affinityOf(id).id}.m4a`;
const ASCEND_GAIN = 4.9;
const STRIKES_AT = 0.84;
const WHILE_SPEAKING = 0.55;
const FADE_IN_MS = 160;
/** The line begins once the strike has rung. */
const SPEAKS_AT_MS = 1500;
const DIPS_MS = 350;

let audible = false;
let silenced = false;
let context: AudioContext | undefined;
const watchers: (() => void)[] = [];

/** Whether the chimes are on. */
export const chimesOn = () => audible;
/** Whether the visitor has turned sound off, rather than just never turned it on. */
export const isSilenced = () => silenced;
/** Runs now and whenever the sound is turned on or off. */
export function onSound(run: () => void) {
  watchers.push(run);
  run();
}

export function setSound(on: boolean) {
  audible = on;
  silenced = !on;
  if (on) {
    if (window.AudioContext) context ??= new AudioContext();
    context?.resume();
  } else {
    context?.suspend();
    hush();
  }
  watchers.forEach((run) => run());
}

const CUES = {
  flip: [293.66, 440, 587.33],
  scene: [146.83, 220, 440],
  card: [220, 330],
};

/** A soft chime of two or three notes, one after the other. */
export function cue(kind: keyof typeof CUES) {
  if (!audible || !context) return;
  const ctx = context;
  CUES[kind].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + 0.074 * i;
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.033, t + 0.032);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.12);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 1.13);
  });
}

// --- A Lord's Ascension
let swell: HTMLAudioElement | undefined;
let mixing = 0;
let line: HTMLAudioElement | undefined;
let waiting = 0;

/** Stops an Ascension's sound. */
export function hush() {
  clearTimeout(waiting);
  clearInterval(mixing);
  swell?.pause();
  line?.pause();
}

/**
 * The sound of a Lord's affinity as they Ascend. It dips at `speaks` ms, if they
 * speak. For a card turned over on the spot (`quick`), it starts just before its strike.
 */
export function soundAscension(id: string, speaks = Infinity, quick = false) {
  hush();
  if (silenced) return;
  const start = quick ? STRIKES_AT - 0.18 : 0;
  const a = new Audio(asset('voice', ascendSound(id)));
  a.currentTime = start;
  a.volume = 0;
  a.play().catch(() => {});
  swell = a;
  const begun = performance.now();
  let caughtUp = false;
  // One that starts partway in rises from silence, so it doesn't click.
  mixing = window.setInterval(() => {
    const t = (a.currentTime - start) * 1000;
    // If it was late to load, skip ahead to where the card will be once the skip is done.
    const late = performance.now() - begun - t;
    if (!caughtUp && t > 0) {
      caughtUp = true;
      if (late > 70) a.currentTime += (late + 80) / 1000;
    }
    const risen = start ? Math.min(1, Math.max(0, t) / FADE_IN_MS) : 1;
    const dipped = Math.min(1, Math.max(0, (t - speaks) / DIPS_MS));
    a.volume = ASCEND_GAIN * GAME_VOLUME * risen * (1 - dipped * (1 - WHILE_SPEAKING));
    if (a.ended) clearInterval(mixing);
  }, 15);
}

/** The affinity's sound as the card turns, then the Lord's own line. With the card already turned (`late`), just the line. */
export function voiceAscension(id: string, late = false) {
  hush();
  if (silenced) return;
  if (!late) soundAscension(id, SPEAKS_AT_MS);
  const voice = VOICES[id];
  if (!voice) return;
  const said = new Audio(asset('voice', `${id}.mp3`));
  said.preload = 'auto';
  said.volume = Math.min(1, voice.gain * GAME_VOLUME);
  line = said;
  waiting = window.setTimeout(
    () => {
      if (document.hidden) return;
      said.currentTime = voice.from ?? 0;
      said.play().catch(() => {});
    },
    late ? 250 : SPEAKS_AT_MS,
  );
}

const fetched = new Set<string>();

/** Fetches a Lord's line and the sound under it, so they're there the moment the card turns. */
export function readyVoice(id: string) {
  if (!VOICES[id] || silenced || import.meta.env.DEV) return;
  for (const file of [`${id}.mp3`, ascendSound(id)]) {
    if (fetched.has(file)) continue;
    fetched.add(file);
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = asset('voice', file);
    document.head.append(link);
  }
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) hush();
});
