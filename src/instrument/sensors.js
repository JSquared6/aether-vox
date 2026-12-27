/**
 * Phone sensors, combined into one extra field strength in milligauss.
 *  - Magnetometer: the real magnetic field. Most browsers hide it, so expect it to be missing.
 *  - Motion and orientation: moving the phone kicks the needle.
 * With no sensors at all, the meter runs on its simulated drift alone.
 */
import { MS_PER_S } from '../time.js';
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

let source = 'SIM'; // SIM | MOTION | MAG, shown on the meter
let kickMg = 0;
let magnetic = { baseline: null, latest: null, offsetMicrotesla: 0 };
let stopFunctions = [];
let running = false;

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const addKick = (mg, max) => {
  kickMg = Math.max(kickMg, Math.min(max, mg));
};
/** Smallest angle between two headings, so 359° to 1° counts as 2°. */
const angleBetween = (a, b) => {
  const gap = Math.abs(a - b) % FULL_TURN_DEG;
  return Math.min(gap, FULL_TURN_DEG - gap);
};

function listen(type, handler) {
  window.addEventListener(type, handler);
  stopFunctions.push(() => window.removeEventListener(type, handler));
}

/** iPhones ask the user first, and only if this runs directly inside a tap. */
async function askPermission() {
  const requests = [window.DeviceMotionEvent, window.DeviceOrientationEvent]
    .filter((sensor) => typeof sensor?.requestPermission === 'function')
    .map((sensor) => sensor.requestPermission());
  await Promise.allSettled(requests); // refused: the simulated drift takes over
}

function watchMotion() {
  let previous = null;
  listen('devicemotion', ({ accelerationIncludingGravity: now, rotationRate: spin }) => {
    if (now?.x == null) return; // computers send empty events
    if (source === 'SIM') source = 'MOTION';
    if (previous) {
      const spinRate = Math.hypot(spin?.alpha ?? 0, spin?.beta ?? 0, spin?.gamma ?? 0);
      addKick(distance(now, previous) * KICK.mgPerAcceleration + spinRate * KICK.mgPerSpin, KICK.maxMg);
    }
    previous = { x: now.x, y: now.y, z: now.z };
  });
}

function watchOrientation() {
  let previous = null;
  listen('deviceorientation', ({ alpha, beta, gamma }) => {
    if (beta == null) return;
    const now = { alpha: alpha ?? 0, beta, gamma: gamma ?? 0, at: performance.now() / MS_PER_S };
    if (previous) {
      const turned = ['alpha', 'beta', 'gamma'].reduce(
        (sum, axis) => sum + angleBetween(now[axis], previous[axis]),
        0,
      );
      const seconds = Math.max(MIN_ORIENTATION_GAP_S, now.at - previous.at);
      addKick((turned / seconds) * KICK.mgPerTurn, KICK.maxTurnMg);
    }
    previous = now;
  });
}

function watchMagnetometer() {
  if (!('Magnetometer' in window)) return;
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

/** Starts every sensor there is. Must be called directly from a tap. */
export async function startSensors() {
  if (running) return;
  running = true;
  await askPermission();
  if (!running) return; // switched off again while the permission prompt was open
  watchMotion();
  watchOrientation();
  watchMagnetometer();
}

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

/** Fades the movement kick by `dt` seconds and returns { fieldMg, source }. */
export function readSensors(dt) {
  kickMg *= Math.exp(-dt * KICK.fadePerS);
  return { fieldMg: kickMg + magnetic.offsetMicrotesla * MG_PER_MICROTESLA, source };
}

/** Lets the haunting twitch the needle the same way a movement does. */
export const twitch = (mg) => addKick(mg, KICK.maxMg);
