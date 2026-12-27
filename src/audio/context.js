/**
 * The one shared AudioContext. Browsers only allow sound after a tap, so it is created on the first one.
 *
 *   every sound ─> master (volume, mute) ─> compressor ─> speaker
 *                    └─> analyser (feeds the waterfall display)
 *
 * @module
 */

/**
 * @typedef {object} AudioParts
 * What every sound needs: where to play it, and noise to make it from.
 * @property {AudioContext} ctx
 * @property {GainNode} master every sound connects to this; it holds the volume
 * @property {AnalyserNode} analyser
 * @property {AudioBuffer} noise white noise
 */
const MASTER_VOLUME = 0.9;
const MUTE_FADE_S = 0.02;
const NOISE_SECONDS = 2;
const ANALYSER_FFT = 512;
const ANALYSER_SMOOTHING = 0.4;

/**
 * The audio parts, or null before the first tap.
 *
 * @type {AudioParts | null}
 */
let audio = null; // { ctx, master, analyser, noise }
let muted = false;

/**
 * Fills a buffer with white noise. Clicks, clunks and static are all cut from it.
 *
 * @param {AudioContext} ctx
 * @returns {AudioBuffer}
 */
function createNoise(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/**
 * Makes a node that measures how loud each pitch is, for the waterfall display.
 *
 * @param {AudioContext} ctx
 * @returns {AnalyserNode}
 */
export function createAnalyser(ctx) {
  const analyser = ctx.createAnalyser();
  analyser.fftSize = ANALYSER_FFT;
  analyser.smoothingTimeConstant = ANALYSER_SMOOTHING;
  return analyser;
}

/**
 * Builds the shared audio parts.
 *
 * @returns {AudioParts | null} null when the browser has no Web Audio
 */
function createAudio() {
  const Context = window.AudioContext ?? window.webkitAudioContext;
  if (!Context) return null;
  const ctx = new Context();
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : MASTER_VOLUME;
  master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
  const analyser = createAnalyser(ctx);
  master.connect(analyser);
  setAudioSession('ambient');
  return { ctx, master, analyser, noise: createNoise(ctx) };
}

/**
 * iPhone (iOS 17+) only. 'ambient' mixes with the user's music and obeys the silent switch;
 * 'play-and-record' is needed while the microphone is open.
 *
 * @param {'ambient' | 'play-and-record'} type
 */
export function setAudioSession(type) {
  if (navigator.audioSession) navigator.audioSession.type = type;
}

/**
 * Creates or wakes the audio. Call from a tap.
 *
 * @returns {AudioContext | null} null when the browser has no Web Audio
 */
export function ensureAudio() {
  audio ??= createAudio();
  if (audio && audio.ctx.state !== 'running') audio.ctx.resume().catch(() => {}); // the next tap tries again
  return audio?.ctx ?? null;
}

/**
 * The audio parts, or null when sound cannot play right now. Sounds sent to a paused context would
 * queue up and all play late, so callers skip them instead.
 *
 * @returns {AudioParts | null}
 */
export const liveAudio = () => (audio?.ctx.state === 'running' ? audio : null);

/**
 * The node that measures the app's own sound.
 *
 * @returns {AnalyserNode | null} null before the first tap
 */
export const getAnalyser = () => audio?.analyser ?? null;

/**
 * Whether the SOUND switch is off.
 *
 * @returns {boolean}
 */
export const isMuted = () => muted;
/**
 * Mutes or unmutes everything.
 *
 * @param {boolean} on true to mute
 */
export function setMuted(on) {
  muted = on;
  audio?.master.gain.setTargetAtTime(on ? 0 : MASTER_VOLUME, audio.ctx.currentTime, MUTE_FADE_S);
}

for (const gesture of ['pointerdown', 'touchend', 'keydown']) {
  window.addEventListener(gesture, ensureAudio, { capture: true, passive: true });
}
