/**
 * Short one-shot sounds, all synthesized. Frequencies in Hz, times in seconds, volumes 0 to 1.
 *
 * @module
 */
/** @import { AudioParts } from './context.js' */
import { liveAudio } from './context.js';
import { randomIn } from '../random.js';

export { isMuted } from './context.js';

const SILENCE = 0.0001; // exponential fades cannot reach zero
const NOISE_START_RANGE_S = 1.5; // start somewhere random in the noise so no two clicks match

/** Volumes for clunk(), from a light key press to a heavy switch. */
export const CLUNK = { light: 0.4, key: 0.5, button: 0.6, switch: 0.8 };

const CLICK = {
  bandHz: [1800, 3200],
  q: 0.9,
  attack: 0.002,
  length: 0.03,
  tickHz: 1800,
  tickShare: 0.12,
  tickLength: 0.012,
};
const THUMP = { fromHz: 150, toHz: 42, drop: 0.12, attack: 0.003, length: 0.16 };
/** Two metal contacts closing just after one another. */
const CONTACTS = [
  { delay: 0, share: 0.6 },
  { delay: 0.055, share: 0.35 },
];
const CONTACT = { aboveHz: 1500, attack: 0.001, length: 0.03 };
const RATCHET = { clicks: 4, gapMs: 45, volume: 0.25 };
const SWEEP = { fromHz: 400, toHz: [3000, 5000], q: 2.5, attack: 0.05 };
const STATIC_TICK = { aboveHz: [800, 2500], attack: 0.004, length: [0.05, 0.18] };

/**
 * A gain node that rises fast and fades out, so notes never end with a pop.
 *
 * @param {AudioParts} audio
 * @param {{ volume: number, attack: number, length: number, delay?: number }} shape times in seconds
 * @returns {GainNode}
 */
function fadingGain({ ctx, master }, { volume, attack, length, delay = 0 }) {
  const start = ctx.currentTime + delay;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(SILENCE, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(volume, SILENCE), start + attack);
  gain.gain.exponentialRampToValueAtTime(SILENCE, start + length);
  gain.connect(master);
  return gain;
}

/**
 * Plays filtered noise.
 *
 * @param {AudioParts} audio
 * @param {object} burst
 * @param {{ type: BiquadFilterType, frequency: number, q?: number }} burst.filter which part of the noise is heard
 * @param {number} burst.volume 0 to 1
 * @param {number} burst.attack seconds until it is loudest
 * @param {number} burst.length seconds until it is silent
 * @param {number} [burst.delay] seconds before it starts
 * @returns {BiquadFilterNode} the filter, so that its pitch can be moved while it plays
 */
function noiseBurst(audio, { filter, volume, attack, length, delay = 0 }) {
  const { ctx, noise } = audio;
  const start = ctx.currentTime + delay;
  const source = ctx.createBufferSource();
  source.buffer = noise;
  source.loop = true;
  const shape = ctx.createBiquadFilter();
  shape.type = filter.type;
  shape.frequency.value = filter.frequency;
  if (filter.q) shape.Q.value = filter.q;
  source.connect(shape).connect(fadingGain(audio, { volume, attack, length, delay }));
  source.start(start, Math.random() * NOISE_START_RANGE_S);
  source.stop(start + length);
  return shape;
}

/**
 * Geiger-counter click.
 *
 * @param {number} volume 0 to 1
 */
export function click(volume) {
  const audio = liveAudio();
  if (!audio) return;
  const { ctx } = audio;
  noiseBurst(audio, {
    filter: { type: 'bandpass', frequency: randomIn(CLICK.bandHz), q: CLICK.q },
    volume,
    attack: CLICK.attack,
    length: CLICK.length,
  });
  const tick = ctx.createOscillator();
  tick.type = 'square';
  tick.frequency.value = CLICK.tickHz;
  tick.connect(
    fadingGain(audio, { volume: volume * CLICK.tickShare, attack: CLICK.attack, length: CLICK.tickLength }),
  );
  tick.start();
  tick.stop(ctx.currentTime + CLICK.tickLength);
}

/**
 * Mechanical relay clunk for switches and buttons.
 *
 * @param {number} [volume] 0 to 1, see CLUNK
 */
export function clunk(volume = CLUNK.switch) {
  const audio = liveAudio();
  if (!audio) return;
  const { ctx } = audio;
  const now = ctx.currentTime;
  const thump = ctx.createOscillator();
  thump.frequency.setValueAtTime(THUMP.fromHz, now);
  thump.frequency.exponentialRampToValueAtTime(THUMP.toHz, now + THUMP.drop);
  thump.connect(fadingGain(audio, { volume, attack: THUMP.attack, length: THUMP.length }));
  thump.start();
  thump.stop(now + THUMP.length);
  for (const { delay, share } of CONTACTS) {
    noiseBurst(audio, {
      filter: { type: 'highpass', frequency: CONTACT.aboveHz },
      volume: volume * share,
      attack: CONTACT.attack,
      length: CONTACT.length,
      delay,
    });
  }
}

/** The calibrate knob's ratchet. */
export function ratchet() {
  for (let i = 0; i < RATCHET.clicks; i += 1) setTimeout(() => click(RATCHET.volume), i * RATCHET.gapMs);
}

/**
 * AM radio being tuned across the dial.
 *
 * @param {number} length seconds
 * @param {number} volume 0 to 1
 */
export function sweep(length, volume) {
  const audio = liveAudio();
  if (!audio) return;
  const filter = noiseBurst(audio, {
    filter: { type: 'bandpass', frequency: SWEEP.fromHz, q: SWEEP.q },
    volume,
    attack: SWEEP.attack,
    length,
  });
  const now = audio.ctx.currentTime;
  filter.frequency.setValueAtTime(SWEEP.fromHz, now);
  filter.frequency.exponentialRampToValueAtTime(randomIn(SWEEP.toHz), now + length);
}

/**
 * A tiny burst of static.
 *
 * @param {number} volume 0 to 1
 */
export function staticTick(volume) {
  const audio = liveAudio();
  if (!audio) return;
  noiseBurst(audio, {
    filter: { type: 'highpass', frequency: randomIn(STATIC_TICK.aboveHz) },
    volume,
    attack: STATIC_TICK.attack,
    length: randomIn(STATIC_TICK.length),
  });
}
