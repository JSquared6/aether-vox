/** The EVP tape library. Audio is kept apart from the main record because it is much larger. */
import * as db from './database.js';
import { hydrateTape, LIMITS } from './schema.js';
import { tellOtherTabs } from './tabs.js';

/** Used only when IndexedDB is blocked (private browsing): these tapes last until the app closes. */
const sessionTapes = new Map();
const listeners = new Set();

export function subscribeTapes(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const tapesChanged = () => listeners.forEach((listener) => listener());

function announce() {
  tellOtherTabs({ tapes: true });
  tapesChanged();
}

/** All tapes, newest first. Throws when they exist but cannot be read, so a backup never leaves them out quietly. */
export async function readAllTapes() {
  const stored = (await db.isBlocked()) ? [] : await db.readTapes();
  const clean = stored.map(hydrateTape).filter(Boolean);
  return [...clean, ...sessionTapes.values()].sort((a, b) => b.ts - a.ts);
}

/** The same list for showing on screen: empty rather than an error. */
export const listTapes = () => readAllTapes().catch(() => []);

/** False when there are tapes that cannot be opened: listTapes() is then empty too. */
export const canReadTapes = () =>
  readAllTapes().then(
    () => true,
    () => false,
  );

const TITLE_NUMBER = /^Tape (\d+)$/;
/** "Tape 4" when the highest numbered tape is "Tape 3". */
export function nextTapeTitle(tapes) {
  const numbers = tapes.map((tape) => Number(TITLE_NUMBER.exec(tape.title)?.[1] ?? 0));
  return `Tape ${Math.max(0, ...numbers) + 1}`;
}

/**
 * Saves a new recording. Resolves { tape, kept }: `kept` is false when the browser allows no storage, so the tape
 * lasts only until the app closes. Throws an Error whose message can be shown to the user.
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

/** Changes a tape's title, category or grade. */
export async function updateTape(id, patch) {
  const change = (tape) => hydrateTape({ ...tape, ...patch, id, data: tape.data });
  if (sessionTapes.has(id)) sessionTapes.set(id, change(sessionTapes.get(id)));
  else await db.changeTape(id, change);
  announce();
}

export async function removeTape(id) {
  if (!sessionTapes.delete(id)) await db.deleteTape(id);
  announce();
}

/** Replaces the whole library (import, undo, erase). Throws, changing nothing, when they cannot be saved. */
export async function replaceTapes(tapes) {
  const blocked = await db.isBlocked();
  if (!blocked) await db.replaceAllTapes(tapes);
  sessionTapes.clear();
  if (blocked) tapes.forEach((tape) => sessionTapes.set(tape.id, tape));
  announce();
}
