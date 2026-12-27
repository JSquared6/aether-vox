/**
 * Sounds that keep going until stopped. Frequencies in Hz, times in seconds, volumes 0 to 1.
 *
 * @module
 */
/** @import { AudioParts } from './context.js' */
import { liveAudio } from './context.js';
import { randomIn } from '../random.js';

/**
 * @typedef {object} Drone
 * A sound that is playing: everything needed to end it.
 * @property {AudioContext} ctx
 * @property {GainNode} output its volume
 * @property {AudioScheduledSourceNode[]} sources everything that was started, and so must be stopped
 */

const STOP_FADE_S = 0.08;
const STOP_AFTER_S = 1; // by then the fade is inaudible

const RADIO = {
  volume: 0.22,
  fadeIn: 0.1,
  startHz: 1500,
  q: 1.6,
  wobble: { hz: 0.35, depthHz: 400 },
  crackle: { hz: 13, depth: 0.3 },
  stationHz: [500, 4500],
  hopEveryMs: 220,
  hopGlide: 0.04,
};

/**
 * Phone speakers cannot play true sub-bass, so the drone also has tones near 80 and 114 Hz.
 * Slightly mistuned pairs (38/41.5 and 76/83) beat against each other, which is what sounds uneasy.
 *
 * @type {{ tones: { hz: number, type: OscillatorType, volume: number }[], belowHz: number, swell: { hz: number,
 *   depthHz: number }, volume: number, glide: number }}
 */
const RUMBLE = {
  tones: [
    { hz: 38, type: 'sine', volume: 1 },
    { hz: 41.5, type: 'sine', volume: 0.9 },
    { hz: 76, type: 'triangle', volume: 0.5 },
    { hz: 83, type: 'triangle', volume: 0.45 },
    { hz: 114, type: 'sawtooth', volume: 0.12 },
  ],
  belowHz: 240,
  swell: { hz: 0.23, depthHz: 60 },
  volume: 0.55,
  glide: 0.6,
};

const BUZZER = { tonesHz: [118, 124], bandHz: 900, q: 0.7, pulseHz: 7, volume: 0.28 };

/**
 * Starts a tone. Remember to put it in the drone's `sources` so it gets stopped.
 *
 * @param {AudioContext} ctx
 * @param {number} hz
 * @param {OscillatorType} [type]
 * @returns {OscillatorNode}
 */
function tone(ctx, hz, type = 'sine') {
  const oscillator = ctx.createOscillator();
  oscillator.type = type;
  oscillator.frequency.value = hz;
  oscillator.start();
  return oscillator;
}

/**
 * Makes a volume control.
 *
 * @param {AudioContext} ctx
 * @param {number} value 1 leaves the sound as it is
 * @returns {GainNode}
 */
function gainOf(ctx, value) {
  const gain = ctx.createGain();
  gain.gain.value = value;
  return gain;
}

/**
 * Makes a filter that lets only part of the sound through.
 *
 * @param {AudioContext} ctx
 * @param {BiquadFilterType} type
 * @param {number} hz where it cuts
 * @param {number} [q] how sharply
 * @returns {BiquadFilterNode}
 */
function filterOf(ctx, type, hz, q) {
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = hz;
  if (q) filter.Q.value = q;
  return filter;
}

/**
 * Fades a drone out, then frees it.
 *
 * @param {Drone} drone
 */
function fadeAndStop(drone) {
  const now = drone.ctx.currentTime;
  drone.output.gain.setTargetAtTime(0, now, STOP_FADE_S);
  drone.sources.forEach((source) => source.stop(now + STOP_AFTER_S));
}

// ---------- Spirit Box static ----------
/** @type {(Drone & { hopper: ReturnType<typeof setInterval> }) | null} */
let radio = null;

/** Starts the Spirit Box's static, which hops from station to station. Does nothing when it already plays. */
export function startRadio() {
  const audio = liveAudio();
  if (!audio || radio) return;
  const { ctx, master, noise } = audio;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  source.start();
  const tuner = filterOf(ctx, 'bandpass', RADIO.startHz, RADIO.q);
  const crackle = gainOf(ctx, 1 - RADIO.crackle.depth);
  const output = gainOf(ctx, 0);
  output.gain.setTargetAtTime(RADIO.volume, ctx.currentTime, RADIO.fadeIn);
  source.connect(tuner).connect(crackle).connect(output).connect(master);

  const wobble = tone(ctx, RADIO.wobble.hz);
  wobble.connect(gainOf(ctx, RADIO.wobble.depthHz)).connect(tuner.frequency);
  const crackler = tone(ctx, RADIO.crackle.hz, 'sawtooth');
  crackler.connect(gainOf(ctx, RADIO.crackle.depth)).connect(crackle.gain);

  const hopper = setInterval(() => {
    tuner.frequency.setTargetAtTime(randomIn(RADIO.stationHz), ctx.currentTime, RADIO.hopGlide);
  }, RADIO.hopEveryMs);
  radio = { ctx, output, sources: [source, wobble, crackler], hopper };
}

/** Fades the static out. */
export function stopRadio() {
  if (!radio) return;
  clearInterval(radio.hopper);
  fadeAndStop(radio);
  radio = null;
}

// ---------- haunting drone ----------
/** @type {Drone | null} */
let rumble = null;

/**
 * Builds the drone, silent at first.
 *
 * @param {AudioParts} audio
 * @returns {Drone}
 */
function createRumble({ ctx, master }) {
  const lowpass = filterOf(ctx, 'lowpass', RUMBLE.belowHz);
  const output = gainOf(ctx, 0);
  lowpass.connect(output).connect(master);
  const tones = RUMBLE.tones.map(({ hz, type, volume }) => {
    const oscillator = tone(ctx, hz, type);
    oscillator.connect(gainOf(ctx, volume)).connect(lowpass);
    return oscillator;
  });
  const swell = tone(ctx, RUMBLE.swell.hz);
  swell.connect(gainOf(ctx, RUMBLE.swell.depthHz)).connect(lowpass.frequency);
  return { ctx, output, sources: [...tones, swell] };
}

/**
 * Sets the ominous low drone's strength, 0 (stopped) to 1.
 *
 * @param {number} level
 */
export function setRumble(level) {
  if (level === 0) {
    if (rumble) fadeAndStop(rumble);
    rumble = null;
    return;
  }
  const audio = liveAudio();
  if (!audio) return;
  rumble ??= createRumble(audio);
  rumble.output.gain.setTargetAtTime(level * RUMBLE.volume, audio.ctx.currentTime, RUMBLE.glide);
}

// ---------- mechanical alarm ----------
/** @type {Drone | null} */
let buzzer = null;

/** Starts the mechanical alarm of the haunting's last stage. Does nothing when it already sounds. */
export function startBuzzer() {
  const audio = liveAudio();
  if (!audio || buzzer) return;
  const { ctx, master } = audio;
  const band = filterOf(ctx, 'bandpass', BUZZER.bandHz, BUZZER.q);
  const pulse = gainOf(ctx, 0.5); // the square wave below swings this between 0 and 1
  const output = gainOf(ctx, BUZZER.volume);
  band.connect(pulse).connect(output).connect(master);
  const tones = BUZZER.tonesHz.map((hz) => {
    const oscillator = tone(ctx, hz, 'square');
    oscillator.connect(band);
    return oscillator;
  });
  const pulser = tone(ctx, BUZZER.pulseHz, 'square');
  pulser.connect(gainOf(ctx, 0.5)).connect(pulse.gain);
  buzzer = { ctx, output, sources: [...tones, pulser] };
}

/** Stops the alarm. */
export function stopBuzzer() {
  if (buzzer) fadeAndStop(buzzer);
  buzzer = null;
}
