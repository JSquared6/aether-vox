/**
 * The secret 3-stage haunting: ten seconds that build from faint ticks to a full manifestation.
 *
 * SAFETY: flashing more than 3 times a second can trigger seizures in people with photosensitive
 * epilepsy. FLASH_HALF_PERIOD_MS keeps us at 2.5 flashes a second. Do not lower it below 170.
 * tests/unit/director.test.js guards this. Screen and camera light share one clock so they never add up.
 */
import { ensureAudio } from '../audio/context.js';
import { startBuzzer, stopBuzzer, setRumble } from '../audio/drones.js';
import { click, staticTick } from '../audio/sounds.js';
import { speakNext } from '../audio/spiritBox.js';
import { awakeOff, awakeOn } from '../device/awake.js';
import { setBusy } from '../device/busy.js';
import { BUZZ, haptic } from '../device/haptic.js';
import { torchInit, torchRelease, torchSet } from '../device/torch.js';
import { setHaunt } from './emf.js';
import { twitch } from './sensors.js';
import { randomIn } from '../random.js';

export const STAGE = { none: 0, infestation: 1, oppression: 2, manifestation: 3 };

/** When each stage starts, in ms after arming. */
export const TIMELINE = { oppressionMs: 3500, whisperMs: 4200, manifestationMs: 7000, endMs: 10000 };
export const FLASH_HALF_PERIOD_MS = 200;

const TICK_MS = 50;
const TORCH_WAIT_MS = 1500; // how long to wait for the camera before flashing the screen instead

const INFESTATION = {
  gapMs: [350, 1100],
  twitchMg: [0.8, 2.4],
  tickVolume: [0.08, 0.2],
  clickChance: 0.5,
  clickVolume: 0.4,
  jitterMg: 0.6,
};
const OPPRESSION = {
  fieldMg: [2, 6],
  coldF: [2, 8],
  rumble: [0.3, 0.75],
  jitterMg: 1.2,
  tickChance: 0.06,
  tickVolume: 0.12,
};
const MANIFESTATION = { fieldMg: [8, 24], riseMs: 600, coldF: 14, jitterMg: 4.4, rumble: 1 };

const IDLE_STATE = { stage: STAGE.none, flash: false };
let state = IDLE_STATE;
let startedAt = 0;
let ticker = null;
let strobe = null;
let nextTwitchMs = 0;
let whispered = false;
let flashingAllowed = true;
let cameraLightAllowed = false;

const listeners = new Set();
/** `listener` receives { stage, flash } whenever either changes. */
export function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
function setState(change) {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener(state));
}

/** The value `progress` (0 to 1) of the way through a range. */
const along = ([from, to], progress) => from + (to - from) * Math.min(1, progress);

export const isActive = () => ticker !== null;
/** Turns the Stage 3 strobe on or off for people who must avoid flashing lights. Off works at once. */
export function setFlashingAllowed(allowed) {
  flashingAllowed = allowed;
  if (!allowed) stopStrobe();
}

/** Adds the camera light to the strobe. The user switches this on, because it makes the browser ask for the camera. */
export const setCameraLightAllowed = (allowed) => {
  cameraLightAllowed = allowed;
};

function stopStrobe() {
  clearInterval(strobe);
  strobe = null;
  torchRelease();
  if (state.flash) setState({ flash: false });
}

/** Starts the countdown. Nothing on screen or in the speaker gives it away. */
export function arm() {
  if (isActive()) return;
  ensureAudio();
  setBusy('haunt', true);
  awakeOn('haunt');
  startedAt = Date.now();
  nextTwitchMs = 0;
  whispered = false;
  ticker = setInterval(tick, TICK_MS);
}

/** Ends the haunting, at any stage, and puts everything back to normal. */
export function disarm() {
  clearInterval(ticker);
  ticker = null;
  stopStrobe();
  setRumble(0);
  stopBuzzer();
  setHaunt();
  setBusy('haunt', false);
  awakeOff('haunt');
  setState(IDLE_STATE);
}

function stageAt(elapsedMs) {
  if (elapsedMs < TIMELINE.oppressionMs) return STAGE.infestation;
  if (elapsedMs < TIMELINE.manifestationMs) return STAGE.oppression;
  return STAGE.manifestation;
}

function tick() {
  const elapsedMs = Date.now() - startedAt;
  if (elapsedMs >= TIMELINE.endMs) {
    disarm();
    return;
  }
  const stage = stageAt(elapsedMs);
  if (stage !== state.stage) {
    setState({ stage });
    if (stage === STAGE.manifestation) beginManifestation();
  }
  if (stage === STAGE.infestation) infest(elapsedMs);
  else if (stage === STAGE.oppression) oppress(elapsedMs);
  else manifest(elapsedMs);
}

/** Stage 1: static ticks and small needle twitches. */
function infest(elapsedMs) {
  setHaunt({ jitterMg: INFESTATION.jitterMg });
  if (elapsedMs < nextTwitchMs) return;
  nextTwitchMs = elapsedMs + randomIn(INFESTATION.gapMs);
  twitch(randomIn(INFESTATION.twitchMg));
  staticTick(randomIn(INFESTATION.tickVolume));
  if (Math.random() < INFESTATION.clickChance) click(INFESTATION.clickVolume);
}

/** Stage 2: a growing drone, a rising field and one whispered word. */
function oppress(elapsedMs) {
  const progress = (elapsedMs - TIMELINE.oppressionMs) / (TIMELINE.manifestationMs - TIMELINE.oppressionMs);
  setRumble(along(OPPRESSION.rumble, progress));
  setHaunt({
    fieldMg: along(OPPRESSION.fieldMg, progress),
    coldF: along(OPPRESSION.coldF, progress),
    jitterMg: OPPRESSION.jitterMg,
  });
  if (!whispered && elapsedMs >= TIMELINE.whisperMs) {
    whispered = true;
    speakNext({ whisper: true });
  }
  if (Math.random() < OPPRESSION.tickChance) staticTick(OPPRESSION.tickVolume);
}

/** Stage 3: the needle slams into the red. */
function manifest(elapsedMs) {
  const progress = (elapsedMs - TIMELINE.manifestationMs) / MANIFESTATION.riseMs;
  setHaunt({
    fieldMg: along(MANIFESTATION.fieldMg, progress),
    coldF: MANIFESTATION.coldF,
    jitterMg: MANIFESTATION.jitterMg,
  });
}

async function beginManifestation() {
  setRumble(MANIFESTATION.rumble);
  startBuzzer();
  haptic(BUZZ.manifest);
  if (!flashingAllowed) return;

  const gaveUp = new Promise((resolve) => setTimeout(resolve, TORCH_WAIT_MS, false));
  const torchReady = (cameraLightAllowed ? torchInit() : Promise.resolve(false)).then((ready) => {
    if (!isActive() || !flashingAllowed) torchRelease(); // granted too late: do not leave the camera on
    return ready;
  });
  const hasTorch = await Promise.race([torchReady, gaveUp]);
  if (state.stage !== STAGE.manifestation || !flashingAllowed) return;
  let lit = false;
  strobe = setInterval(() => {
    lit = !lit;
    if (hasTorch) torchSet(lit);
    setState({ flash: lit });
  }, FLASH_HALF_PERIOD_MS);
}
