/**
 * The one shared AudioContext. Browsers only allow sound after a tap, so it is created on the first one.
 *
 *   every sound ─> master (volume, mute) ─> compressor ─> speaker
 *                    └─> analyser (feeds the waterfall display)
 */
const MASTER_VOLUME = 0.9;
const MUTE_FADE_S = 0.02;
const NOISE_SECONDS = 2;
export const ANALYSER_FFT = 512;
export const ANALYSER_SMOOTHING = 0.4;

let audio = null; // { ctx, master, analyser, noise }
let muted = false;

function createNoise(ctx) {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * NOISE_SECONDS, ctx.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

export function createAnalyser(ctx) {
  const analyser = ctx.createAnalyser();
  analyser.fftSize = ANALYSER_FFT;
  analyser.smoothingTimeConstant = ANALYSER_SMOOTHING;
  return analyser;
}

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
 */
export function setAudioSession(type) {
  if (navigator.audioSession) navigator.audioSession.type = type;
}

/** Creates or wakes the audio. Call from a tap. Returns the AudioContext, or null without support. */
export function ensureAudio() {
  audio ??= createAudio();
  if (audio && audio.ctx.state !== 'running') audio.ctx.resume().catch(() => {}); // the next tap tries again
  return audio?.ctx ?? null;
}

/**
 * The audio parts, or null when sound cannot play right now. Sounds sent to a paused context would
 * queue up and all play late, so callers skip them instead.
 */
export const liveAudio = () => (audio?.ctx.state === 'running' ? audio : null);

export const getAnalyser = () => audio?.analyser ?? null;

export const isMuted = () => muted;
export function setMuted(on) {
  muted = on;
  audio?.master.gain.setTargetAtTime(on ? 0 : MASTER_VOLUME, audio.ctx.currentTime, MUTE_FADE_S);
}

for (const gesture of ['pointerdown', 'touchend', 'keydown']) {
  window.addEventListener(gesture, ensureAudio, { capture: true, passive: true });
}
