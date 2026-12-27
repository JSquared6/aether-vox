/**
 * The EVP tape library. Audio is kept apart from the main record because it is much larger.
 *
 * @module
 */
/** @import { Tape } from './schema.js' */
import * as db from './database.js';
import { hydrateTape, LIMITS } from './schema.js';
import { tellOtherTabs } from './tabs.js';

/**
 * Used only when IndexedDB is blocked (private browsing): these tapes last until the app closes.
 *
 * @type {Map<string, Tape>}
 */
const sessionTapes = new Map();
/** @type {Set<() => void>} */
const listeners = new Set();

/**
 * Calls `listener` whenever the tape library changes.
 *
 * @param {() => void} listener
 * @returns {() => void} stops listening
 */
export function subscribeTapes(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
/** Tells this tab's listeners that the library changed. */
export const tapesChanged = () => listeners.forEach((listener) => listener());

/** Tells the listeners and every other tab. */
function announce() {
  tellOtherTabs({ tapes: true });
  tapesChanged();
}

/**
 * All tapes, newest first.
 *
 * @returns {Promise<Tape[]>}
 * @throws {Error} when they exist but cannot be read, so that a backup never leaves them out quietly
 */
export async function readAllTapes() {
  const stored = (await db.isBlocked()) ? [] : await db.readTapes();
  const clean = /** @type {Tape[]} */ (stored.map(hydrateTape).filter(Boolean));
  return [...clean, ...sessionTapes.values()].sort((a, b) => b.ts - a.ts);
}

/**
 * The same list for showing on screen: empty rather than an error.
 *
 * @returns {Promise<Tape[]>}
 */
export const listTapes = () => readAllTapes().catch(() => []);

/**
 * False when there are tapes that cannot be opened: listTapes() is then empty too.
 *
 * @returns {Promise<boolean>}
 */
export const canReadTapes = () =>
  readAllTapes().then(
    () => true,
    () => false,
  );

const TITLE_NUMBER = /^Tape (\d+)$/;
/**
 * "Tape 4" when the highest numbered tape is "Tape 3".
 *
 * @param {Tape[]} tapes
 * @returns {string}
 */
export function nextTapeTitle(tapes) {
  const numbers = tapes.map((tape) => Number(TITLE_NUMBER.exec(tape.title)?.[1] ?? 0));
  return `Tape ${Math.max(0, ...numbers) + 1}`;
}

/**
 * Saves a new recording.
 *
 * @param {unknown} raw checked like any saved tape
 * @returns {Promise<{ tape: Tape, kept: boolean }>} `kept` is false when the browser allows no storage, so the tape
 *   lasts only until the app closes
 * @throws {Error} with a message that can be shown to the user
 */
export async function addTape(raw) {
  const tape = hydrateTape(raw);
  if (!tape) throw new Error('Nothing was recorded. Press REC to try again.');
  if ((await listTapes()).length >= LIMITS.tapes)
    throw new Error('Your tape library is full. Delete a tape, then record again.');
  let kept = true;
  try {
    await db.writeTape(tape);
  } catch (error) {
    if (db.isQuotaError(error))
      throw new Error('Your phone is out of space. Save a backup or delete some tapes, then record again.');
    if (!(await db.isBlocked()))
      throw new Error('The tape could not be saved. Close other Aether Vox windows, then try again.');
    sessionTapes.set(tape.id, tape);
    kept = false;
  }
  announce();
  return { tape, kept };
}

/**
 * Changes a tape's title, category or grade.
 *
 * @param {string} id
 * @param {Partial<Pick<Tape, 'title' | 'category' | 'grade'>>} patch
 * @returns {Promise<void>}
 */
export async function updateTape(id, patch) {
  const change = (/** @type {Tape} */ tape) => hydrateTape({ ...tape, ...patch, id, data: tape.data });
  const inSession = sessionTapes.get(id);
  const changed = inSession && change(inSession);
  if (changed) sessionTapes.set(id, changed);
  else await db.changeTape(id, change);
  announce();
}

/**
 * Deletes a tape.
 *
 * @param {string} id
 * @returns {Promise<void>}
 */
export async function removeTape(id) {
  if (!sessionTapes.delete(id)) await db.deleteTape(id);
  announce();
}

/**
 * Replaces the whole library (import, undo, erase).
 *
 * @param {Tape[]} tapes
 * @returns {Promise<void>}
 * @throws {Error} when they cannot be saved; nothing has changed then
 */
export async function replaceTapes(tapes) {
  const blocked = await db.isBlocked();
  if (!blocked) await db.replaceAllTapes(tapes);
  sessionTapes.clear();
  if (blocked) tapes.forEach((tape) => sessionTapes.set(tape.id, tape));
  announce();
}
