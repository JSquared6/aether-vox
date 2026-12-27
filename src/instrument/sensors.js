/**
 * Phone sensors, combined into one extra field strength in milligauss.
 *  - Magnetometer: the real magnetic field. Most browsers hide it, so expect it to be missing.
 *  - Motion and orientation: moving the phone kicks the needle.
 * With no sensors at all, the meter runs on its simulated drift alone.
 *
 * @module
 */
import { MS_PER_S } from '../time.js';

/**
 * @typedef {'SIM' | 'MOTION' | 'MAG'} SensorSource
 * What drives the needle: simulation, phone movement or the real magnetic sensor.
 */
/**
 * @typedef {{ x: number, y: number, z: number }} Point
 * A direction and strength in space.
 */

const MG_PER_MICROTESLA = 10;
const MAGNETOMETER_HZ = 30;
const MAGNETIC_SMOOTHING = 0.35; // share of each new reading that is let through

/** How hard movement kicks the needle, and how quickly the kick dies away. */
const KICK = {
  mgPerAcceleration: 0.9, // per m/s² of change between readings
  mgPerSpin: 0.035, // per degree/s from the gyroscope
  mgPerTurn: 0.02, // per degree/s from the compass angles
  maxMg: 12,
  maxTurnMg: 8,
  fadePerS: 2.6,
};
const MIN_ORIENTATION_GAP_S = 0.016;
const FULL_TURN_DEG = 360;

/**
 * What drives the needle; shown on the meter.
 *
 * @type {SensorSource}
 */
let source = 'SIM';
let kickMg = 0;
/** @type {{ baseline: Point | null, latest: Point | null, offsetMicrotesla: number }} */
let magnetic = { baseline: null, latest: null, offsetMicrotesla: 0 };
/** @type {(() => void)[]} */
let stopFunctions = [];
let running = false;

/**
 * How far apart two points are.
 *
 * @param {Point} a
 * @param {Point} b
 * @returns {number}
 */
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
/**
 * Moves the needle at once; the kick then fades. Of several kicks the strongest counts.
 *
 * @param {number} mg
 * @param {number} max
 */
const addKick = (mg, max) => {
  kickMg = Math.max(kickMg, Math.min(max, mg));
};
/**
 * Smallest angle between two headings, so 359° to 1° counts as 2°.
 *
 * @param {number} a degrees
 * @param {number} b degrees
 * @returns {number} degrees
 */
const angleBetween = (a, b) => {
  const gap = Math.abs(a - b) % FULL_TURN_DEG;
  return Math.min(gap, FULL_TURN_DEG - gap);
};

/**
 * Listens to a window event until stopSensors().
 *
 * @template {keyof WindowEventMap} K
 * @param {K} type
 * @param {(event: WindowEventMap[K]) => void} handler
 */
function listen(type, handler) {
  window.addEventListener(type, handler);
  stopFunctions.push(() => window.removeEventListener(type, handler));
}

/**
 * iPhones ask the user first, and only if this runs directly inside a tap.
 *
 * @returns {Promise<void>}
 */
async function askPermission() {
  /** @type {any[]} requestPermission() exists only on iPhones */
  const sensors = [window.DeviceMotionEvent, window.DeviceOrientationEvent];
  const requests = sensors
    .filter((sensor) => typeof sensor?.requestPermission === 'function')
    .map((sensor) => sensor.requestPermission());
  await Promise.allSettled(requests); // refused: the simulated drift takes over
}

/**
 * How fast the phone turns.
 *
 * @param {DeviceMotionEventRotationRate | null} spin
 * @returns {number} degrees per second
 */
const spinRate = (spin) => Math.hypot(spin?.alpha ?? 0, spin?.beta ?? 0, spin?.gamma ?? 0);

/** Turns shaking and spinning into kicks of the needle. */
function watchMotion() {
  /** @type {Point | null} */
  let previous = null;
  listen('devicemotion', ({ accelerationIncludingGravity: now, rotationRate: spin }) => {
    if (now?.x == null) return; // computers send empty events
    if (source === 'SIM') source = 'MOTION';
    const at = { x: now.x, y: now.y ?? 0, z: now.z ?? 0 };
    if (previous) {
      addKick(distance(at, previous) * KICK.mgPerAcceleration + spinRate(spin) * KICK.mgPerSpin, KICK.maxMg);
    }
    previous = at;
  });
}

/** Turns a change of direction into kicks of the needle. */
function watchOrientation() {
  /** @type {{ alpha: number, beta: number, gamma: number, at: number } | null} */
  let previous = null;
  listen('deviceorientation', ({ alpha, beta, gamma }) => {
    if (beta == null) return;
    const now = { alpha: alpha ?? 0, beta, gamma: gamma ?? 0, at: performance.now() / MS_PER_S };
    if (previous) {
      const turned =
        angleBetween(now.alpha, previous.alpha) +
        angleBetween(now.beta, previous.beta) +
        angleBetween(now.gamma, previous.gamma);
      const seconds = Math.max(MIN_ORIENTATION_GAP_S, now.at - previous.at);
      addKick((turned / seconds) * KICK.mgPerTurn, KICK.maxTurnMg);
    }
    previous = now;
  });
}

/** Follows the real magnetic field, where the browser allows it. */
function watchMagnetometer() {
  if (!window.Magnetometer) return;
  try {
    const sensor = new window.Magnetometer({ frequency: MAGNETOMETER_HZ });
    sensor.addEventListener('reading', () => {
      source = 'MAG';
      magnetic.latest = { x: sensor.x, y: sensor.y, z: sensor.z };
      magnetic.baseline ??= magnetic.latest;
      const change = distance(magnetic.latest, magnetic.baseline) - magnetic.offsetMicrotesla;
      magnetic.offsetMicrotesla += change * MAGNETIC_SMOOTHING;
    });
    sensor.start();
    stopFunctions.push(() => sensor.stop());
  } catch {
    // Blocked by the browser: motion or simulation is used instead.
  }
}

/**
 * Starts every sensor there is. Must be called directly from a tap.
 *
 * @returns {Promise<void>}
 */
export async function startSensors() {
  if (running) return;
  running = true;
  await askPermission();
  if (!running) return; // switched off again while the permission prompt was open
  watchMotion();
  watchOrientation();
  watchMagnetometer();
}

/** Stops them all and forgets every reading. */
export function stopSensors() {
  running = false;
  stopFunctions.forEach((stop) => stop());
  stopFunctions = [];
  source = 'SIM';
  kickMg = 0;
  magnetic = { baseline: null, latest: null, offsetMicrotesla: 0 };
}

/** Takes the present magnetic field as the new "nothing here". */
export function resetSensorBaseline() {
  magnetic.baseline = magnetic.latest;
  magnetic.offsetMicrotesla = 0;
  kickMg = 0;
}

/**
 * Fades the movement kick and adds up what all sensors say.
 *
 * @param {number} dt seconds since the last call
 * @returns {{ fieldMg: number, source: SensorSource }}
 */
export function readSensors(dt) {
  kickMg *= Math.exp(-dt * KICK.fadePerS);
  return { fieldMg: kickMg + magnetic.offsetMicrotesla * MG_PER_MICROTESLA, source };
}

/**
 * Lets the haunting twitch the needle the same way a movement does.
 *
 * @param {number} mg
 */
export const twitch = (mg) => addKick(mg, KICK.maxMg);
