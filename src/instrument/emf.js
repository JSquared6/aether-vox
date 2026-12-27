/**
 * The EMF meter: turns phone sensors into a needle position, 60 times a second.
 *
 *   sensors (sensors.js) ─┐
 *   idle drift ───────────┼─> target (mG) ─> spring ─> needle ─> listeners (Meter.jsx)
 *   haunting (director) ──┘
 *
 * @module
 */
import { click, isMuted } from '../audio/sounds.js';
import { readSensors, resetSensorBaseline } from './sensors.js';
import { randomIn } from '../random.js';
import { MS_PER_S } from '../time.js';

/**
 * @typedef {object} Reading
 * What the meter shows at one moment.
 * @property {number} fieldMg the needle, in milligauss
 * @property {number} peakMg the highest so far
 * @property {number} temperatureF the pretend cold spot
 * @property {import('./sensors.js').SensorSource} source
 */
/**
 * @typedef {object} Influence
 * How the haunting pushes the readings.
 * @property {number} fieldMg added to the field
 * @property {number} jitterMg makes the needle tremble
 * @property {number} coldF degrees the temperature drops
 */

/** The end of the scale. */
export const GAUGE_MAX_MG = 20;
/** Where the red part of the scale begins. */
export const RED_ZONE_MG = 15;

const MAX_FRAME_S = 0.05; // after a pause, do not simulate one giant step

/** Idle drift: a base level, three slow waves that never line up, and a small random wander. */
const IDLE = {
  baseMg: 2,
  waves: [
    { mg: 0.9, radPerS: 0.37, phase: 0 },
    { mg: 0.6, radPerS: 0.91, phase: 2 },
    { mg: 0.35, radPerS: 2.3, phase: 0 },
  ],
  wanderMg: 1.2, // furthest the random part may stray
  wanderPull: 0.9, // per second, back towards zero
  wanderStrength: 0.55,
  jitterMg: 0.25,
  scaleWithSensors: 0.55, // real sensors already move the needle, so drift less
  zeroedShare: 0.85, // how much of the drift Zero Calibrate removes
};

/** Now and then the field swells for no reason at all. Slow enough to notice, too weak for the red zone. */
const SURGE = { gapS: [25, 60], strengthMg: [4, 9], lengthS: 2.4 };

/** The needle is a mass on a spring; low damping makes it overshoot and quiver like a real one. */
const NEEDLE = {
  stiffness: 95, // higher: snaps to a reading faster
  damping: 11, // higher: quivers less
  overshootMg: 1.5, // how far past full scale the needle can hit its stop
  lowBounce: 0.3, // share of speed kept when it hits the pin at zero
  highBounce: 0.4, // and at full scale
  restMg: 0.02, // closer to zero than this counts as at rest
  restSpeed: 0.05,
};

/** The pretend thermometer. */
const COLD_SPOT = { roomF: 68, swayF: 1.2, swayRadPerS: 0.05, dropAtFullScaleF: 6, followPerS: 0.8 };

/** Geiger clicks come faster as the field rises: rate = base + gain * mG ^ curve. */
const GEIGER = {
  basePerS: 1.2,
  gain: 1.1,
  curve: 1.5,
  maxPerS: 50,
  volume: 0.18,
  volumePerMg: 1 / 40,
  maxExtraVolume: 0.5,
};

const HAUNT_CALM = { fieldMg: 0, jitterMg: 0, coldF: 0 };

let live = false; // powered on, or being haunted
let needleMg = 0;
let needleSpeed = 0;
let peakMg = 0;
let wander = 0;
let zeroOffsetMg = 0;
let temperatureF = COLD_SPOT.roomF;
let surge = { startS: 0, strengthMg: 0 }; // the next one, or the one under way
/** @type {Influence} */
let haunt = HAUNT_CALM;
let lastFrameMs = 0;
/**
 * null while the loop is stopped.
 *
 * @type {number | null}
 */
let frameId = null; // null while the loop is stopped

/** @type {Set<(reading: Reading) => void>} */
const listeners = new Set();
/**
 * Keeps a value between two limits.
 *
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
/**
 * A random number around zero.
 *
 * @param {number} spread from lowest to highest
 * @returns {number}
 */
const randomAround = (spread) => (Math.random() - 0.5) * spread;

/**
 * Picks when the next surge comes and how strong it is.
 *
 * @param {number} afterS the present time, in seconds
 */
function planSurge(afterS) {
  surge = { startS: afterS + randomIn(SURGE.gapS), strengthMg: randomIn(SURGE.strengthMg) };
}

/**
 * What a surge adds to the field right now. Plans the next one when it is over.
 *
 * @param {number} seconds the present time
 * @returns {number} milligauss
 */
function surgeField(seconds) {
  const progress = (seconds - surge.startS) / SURGE.lengthS;
  if (progress < 0) return 0;
  if (progress > 1) {
    planSurge(seconds);
    return 0;
  }
  return surge.strengthMg * Math.sin(Math.PI * progress);
}

/**
 * The field of an empty room, which is never quite still.
 *
 * @param {number} seconds the present time
 * @returns {number} milligauss
 */
function idleDrift(seconds) {
  const waves = IDLE.waves.reduce((sum, w) => sum + w.mg * Math.sin(w.radPerS * seconds + w.phase), 0);
  return IDLE.baseMg + waves + wander;
}

/**
 * Moves the random part of the drift on by one frame.
 *
 * @param {number} dt seconds
 */
function stepWander(dt) {
  const push = randomAround(2) * IDLE.wanderStrength * Math.sqrt(dt); // sqrt keeps it frame-rate independent
  wander = clamp(wander - wander * IDLE.wanderPull * dt + push, -IDLE.wanderMg, IDLE.wanderMg);
}

/**
 * Where the needle wants to go: everything that acts on it, added up.
 *
 * @param {number} seconds the present time
 * @param {number} dt seconds since the last frame
 * @returns {number} milligauss
 */
function targetField(seconds, dt) {
  const sensors = readSensors(dt);
  if (!live) return 0;
  const scale = sensors.source === 'SIM' ? 1 : IDLE.scaleWithSensors;
  const drift = Math.max(0, (idleDrift(seconds) - zeroOffsetMg) * scale);
  const jitter = randomAround(IDLE.jitterMg + haunt.jitterMg);
  return clamp(
    drift + surgeField(seconds) + sensors.fieldMg + haunt.fieldMg + jitter,
    0,
    GAUGE_MAX_MG + NEEDLE.overshootMg,
  );
}

/**
 * Moves the needle one frame towards `target`, as a weight on a spring would.
 *
 * @param {number} target milligauss
 * @param {number} dt seconds
 */
function stepNeedle(target, dt) {
  needleSpeed += (NEEDLE.stiffness * (target - needleMg) - NEEDLE.damping * needleSpeed) * dt;
  needleMg += needleSpeed * dt;
  const highStop = GAUGE_MAX_MG + NEEDLE.overshootMg;
  if (needleMg < 0) {
    needleMg = 0;
    needleSpeed = Math.abs(needleSpeed) * NEEDLE.lowBounce;
  } else if (needleMg > highStop) {
    needleMg = highStop;
    needleSpeed = -Math.abs(needleSpeed) * NEEDLE.highBounce;
  }
}

/**
 * Lets the pretend temperature follow the needle: the stronger the field, the colder.
 *
 * @param {number} shownMg
 * @param {number} seconds the present time
 * @param {number} dt seconds
 */
function stepTemperature(shownMg, seconds, dt) {
  const sway = COLD_SPOT.swayF * Math.sin(COLD_SPOT.swayRadPerS * seconds);
  const drop = (shownMg / GAUGE_MAX_MG) * COLD_SPOT.dropAtFullScaleF + haunt.coldF;
  temperatureF += (COLD_SPOT.roomF + sway - drop - temperatureF) * COLD_SPOT.followPerS * dt;
}

/**
 * Clicks now and then, faster as the field rises.
 *
 * @param {number} shownMg
 * @param {number} dt seconds
 */
function maybeClick(shownMg, dt) {
  if (!live || isMuted()) return;
  const perSecond = Math.min(GEIGER.maxPerS, GEIGER.basePerS + GEIGER.gain * shownMg ** GEIGER.curve);
  if (Math.random() < perSecond * dt) {
    click(GEIGER.volume + Math.min(GEIGER.maxExtraVolume, shownMg * GEIGER.volumePerMg));
  }
}

/**
 * One step of the simulation.
 *
 * @param {number} nowMs
 */
function frame(nowMs) {
  const dt = clamp((nowMs - lastFrameMs) / MS_PER_S, 0, MAX_FRAME_S);
  const seconds = nowMs / MS_PER_S;
  lastFrameMs = nowMs;

  stepWander(dt);
  stepNeedle(targetField(seconds, dt), dt);
  const shownMg = clamp(needleMg, 0, GAUGE_MAX_MG);
  if (live) peakMg = Math.max(peakMg, shownMg);
  stepTemperature(shownMg, seconds, dt);
  maybeClick(shownMg, dt);

  const reading = { fieldMg: shownMg, peakMg, temperatureF, source: readSensors(0).source };
  listeners.forEach((listener) => listener(reading));

  const atRest = needleMg < NEEDLE.restMg && Math.abs(needleSpeed) < NEEDLE.restSpeed;
  frameId = live || !atRest ? requestAnimationFrame(frame) : null;
}

/** Starts the simulation, unless it runs already or nobody can see it. */
function startLoop() {
  if (frameId !== null || document.hidden) return;
  lastFrameMs = performance.now();
  frameId = requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && frameId !== null) {
    cancelAnimationFrame(frameId);
    frameId = null;
  } else startLoop(); // stops by itself once the needle is at rest
});

/**
 * Lights the meter up (or lets the needle fall back to zero).
 *
 * @param {boolean} on
 */
export function setLive(on) {
  if (on && !live) planSurge(performance.now() / MS_PER_S);
  live = on;
  if (on) startLoop();
}

/** Zero Calibrate: treats the present surroundings as normal and forgets the peak. */
export function zero() {
  zeroOffsetMg = Math.max(0, idleDrift(performance.now() / MS_PER_S) * IDLE.zeroedShare);
  resetSensorBaseline();
  peakMg = 0;
}

/**
 * Lets the haunting director push the readings. Call with no argument to stop.
 *
 * @param {Partial<Influence>} [influence]
 */
export const setHaunt = (influence = {}) => {
  haunt = { ...HAUNT_CALM, ...influence };
};

/**
 * The highest reading since Power on or Zero Calibrate.
 *
 * @returns {number} milligauss
 */
export const getPeak = () => peakMg;

/**
 * Calls `listener` with the reading, every frame.
 *
 * @param {(reading: Reading) => void} listener
 * @returns {() => void} stops listening
 */
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
