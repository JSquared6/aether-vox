/**
 * The Spirit Box ("Estes mode"): sweeping static that now and then speaks, using the phone's own voice.
 *
 * @module
 */
import { NAMES, WORDS } from '../content/spiritWords.js';
import { isMuted } from './context.js';
import { startRadio, stopRadio } from './drones.js';
import { sweep } from './sounds.js';
import { randomIn } from '../random.js';

/**
 * @typedef {object} SpiritSource
 * Where the words come from and where they go.
 * @property {() => string | null} nextLine the next Séance Script line, or null when there is none
 * @property {(text: string, isName: boolean) => void} onSpoken runs for every word, so that it can also be shown to
 *   people who cannot hear it
 */

const GAP_MS = [3500, 8000]; // silence between words
const TUNING = { seconds: 0.7, volume: 0.3, leadMs: 500 }; // the dial sweep just before a word

/** Low and slow sounds ghostly. Pitch 0 to 2 and rate 0.1 to 10, where 1 is normal speech. */
const VOICE = {
  normal: { pitch: 0.3, rate: 0.6, volume: 0.85 },
  whisper: { pitch: 0.15, rate: 0.5, volume: 0.45 },
};

const LONGEST_NAME_WORDS = 2;

let running = false;
/** @type {string[]} */
let unsaid = []; // names and words not said since the list was last refilled
let quiet = false;
/** @type {ReturnType<typeof setTimeout> | undefined} */
let timer;
/** @type {SpiritSource} */
let source = { nextLine: () => null, onSpoken: () => {} };

/**
 * Connects the Spirit Box to the app.
 *
 * @param {SpiritSource} handlers
 */
export const connect = (handlers) => {
  source = handlers;
};

/**
 * An installed English voice if there is one: online voices are silent without a signal.
 *
 * @returns {SpeechSynthesisVoice | null} null when the phone has no voice of its own
 */
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  const offline = voices.filter((voice) => voice.localService);
  return offline.find((voice) => voice.lang.startsWith('en')) ?? offline[0] ?? null;
}

/**
 * The next script line (one or two words count as a name), or a random word when the script is empty.
 * No word comes twice until all have been said.
 *
 * @returns {{ text: string, isName: boolean }}
 */
function nextPhrase() {
  const line = source.nextLine();
  if (line) return { text: line, isName: line.split(/\s+/).length <= LONGEST_NAME_WORDS };
  if (unsaid.length === 0) unsaid = [...NAMES, ...WORDS];
  const [text] = unsaid.splice(Math.floor(Math.random() * unsaid.length), 1);
  return { text, isName: NAMES.includes(text) };
}

/**
 * Says `text` in one of the VOICE styles, unless the sound is off.
 *
 * @param {string} text
 * @param {{ pitch: number, rate: number, volume: number }} style
 */
function speak(text, style) {
  if (isMuted() || !('speechSynthesis' in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  Object.assign(utterance, style);
  const voice = pickVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }
  speechSynthesis.speak(utterance);
}

/**
 * Says the next phrase. With the sound off it is only shown.
 *
 * @param {object} [options]
 * @param {boolean} [options.whisper] say it more quietly, as in the haunting
 */
export function speakNext({ whisper: whispered = false } = {}) {
  const { text, isName } = nextPhrase();
  source.onSpoken(text, isName && !quiet); // behind a screen, nobody was asked to remember a name
  speak(text, whispered ? VOICE.whisper : VOICE.normal);
}

/**
 * Whispers a given text. Nothing is shown: the caller must offer it to people who cannot hear it.
 *
 * @param {string} text
 */
export function whisper(text) {
  sweep(TUNING.seconds, TUNING.volume);
  speak(text, VOICE.whisper);
}

/**
 * While quiet the static goes on, but nobody speaks: used while a screen covers the unit.
 *
 * @param {boolean} on
 */
export const setQuiet = (on) => {
  quiet = on;
};

/** Waits a random while, tunes the dial, says a word, and starts over. */
function scheduleNextWord() {
  timer = setTimeout(() => {
    if (quiet) {
      scheduleNextWord();
      return;
    }
    sweep(TUNING.seconds, TUNING.volume);
    timer = setTimeout(() => {
      speakNext();
      scheduleNextWord();
    }, TUNING.leadMs);
  }, randomIn(GAP_MS));
}

/** Switches the Spirit Box on. Does nothing when it already runs. */
export function startSpiritBox() {
  if (running) return;
  running = true;
  startRadio();
  scheduleNextWord();
}

/** Switches it off and cuts short what it is saying. */
export function stopSpiritBox() {
  running = false;
  clearTimeout(timer);
  stopRadio();
  window.speechSynthesis?.cancel();
}
