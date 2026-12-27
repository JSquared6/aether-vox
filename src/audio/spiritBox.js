/** The Spirit Box ("Estes mode"): sweeping static that now and then speaks, using the phone's own voice. */
import { NAMES, WORDS } from '../content/spiritWords.js';
import { isMuted } from './context.js';
import { startRadio, stopRadio } from './drones.js';
import { sweep } from './sounds.js';

const GAP_MS = { min: 3500, max: 8000 }; // silence between words
const TUNING = { seconds: 0.7, volume: 0.3, leadMs: 500 }; // the dial sweep just before a word

/** Low and slow sounds ghostly. Pitch 0 to 2 and rate 0.1 to 10, where 1 is normal speech. */
const VOICE = {
  normal: { pitch: 0.3, rate: 0.6, volume: 0.85 },
  whisper: { pitch: 0.15, rate: 0.5, volume: 0.45 },
};

let running = false;
let timer = null;
let source = { nextLine: () => null, onSpoken: () => {} };

/**
 * Connects the Spirit Box to the app. nextLine() gives the next Séance Script line, or null when there is none;
 * onSpoken(text, isName) runs for every word, so it can also be shown to people who cannot hear it.
 */
export const connect = (handlers) => {
  source = handlers;
};

/** An installed English voice if there is one: online voices are silent without a signal. */
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  const offline = voices.filter((voice) => voice.localService);
  return offline.find((voice) => voice.lang.startsWith('en')) ?? offline[0] ?? null;
}

/** The next script line (always treated as a name), or a random word when the script is empty. */
function nextPhrase() {
  const line = source.nextLine();
  if (line) return { text: line, isName: true };
  const words = [...NAMES, ...WORDS];
  const text = words[Math.floor(Math.random() * words.length)];
  return { text, isName: NAMES.includes(text) };
}

/** Says the next phrase. With the sound off it is only shown. */
export function speakNext({ whisper = false } = {}) {
  const { text, isName } = nextPhrase();
  source.onSpoken(text, isName);
  if (isMuted() || !('speechSynthesis' in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  Object.assign(utterance, whisper ? VOICE.whisper : VOICE.normal);
  const voice = pickVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  }
  speechSynthesis.speak(utterance);
}

function scheduleNextWord() {
  const wait = GAP_MS.min + Math.random() * (GAP_MS.max - GAP_MS.min);
  timer = setTimeout(() => {
    sweep(TUNING.seconds, TUNING.volume);
    timer = setTimeout(() => {
      speakNext();
      scheduleNextWord();
    }, TUNING.leadMs);
  }, wait);
}

export function startSpiritBox() {
  if (running) return;
  running = true;
  startRadio();
  scheduleNextWord();
}

export function stopSpiritBox() {
  running = false;
  clearTimeout(timer);
  stopRadio();
  window.speechSynthesis?.cancel();
}
