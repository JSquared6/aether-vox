/**
 * Whole-data operations: backup file, restore, undo, and "erase everything".
 *
 * @module
 */
/** @import { AppState, Tape } from './schema.js' */
import * as db from './database.js';
import * as schema from './schema.js';
import * as store from './store.js';
import { tellOtherTabs } from './tabs.js';
import { readAllTapes, replaceTapes } from './tapes.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const REMIND_AFTER_MS = 30 * DAY_MS;
const REMIND_AFTER_CASES = 5;
// Sixty tapes of about 100 KB, as text, fit comfortably below this.
const MAX_FILE_CHARS = 20 * 1024 * 1024;
const BASE64_CHUNK_BYTES = 0x8000; // String.fromCharCode fails on much longer argument lists

/**
 * What was there before the last import, while it can still be undone.
 *
 * @type {{ state: AppState, tapes: Tape[] } | null}
 */
let beforeImport = null;

/**
 * Whether it is time to remind the user of a backup: after some new cases, or a month.
 *
 * @returns {boolean}
 */
export function backupDue() {
  const { cases, casesSinceBackup, lastBackup } = store.getState();
  if (cases.length === 0) return false;
  return (
    casesSinceBackup >= REMIND_AFTER_CASES || (lastBackup > 0 && Date.now() - lastBackup > REMIND_AFTER_MS)
  );
}

/** Starts the reminder's count again. Call after a backup was saved. */
export const markBackedUp = () =>
  store.update((s) => {
    s.lastBackup = Date.now();
    s.casesSinceBackup = 0;
  });

/**
 * Turns raw audio into text, so that it fits in a JSON file.
 *
 * @param {ArrayBuffer} buffer
 * @returns {string}
 */
function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK_BYTES) {
    binary += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK_BYTES));
  }
  return btoa(binary);
}

/**
 * The reverse of toBase64().
 *
 * @param {unknown} text
 * @returns {ArrayBuffer | null} null when the text is damaged; hydrateTape() then drops the tape
 */
function fromBase64(text) {
  try {
    return Uint8Array.from(atob(String(text)), (char) => char.charCodeAt(0)).buffer;
  } catch {
    return null;
  }
}

/**
 * The backup file's text. It works even when storage is full. A new saved field must be added here and in
 * importBackup() to be part of backups. Settings are left out on purpose: they belong to the phone.
 *
 * @returns {Promise<string>}
 * @throws {Error} when any saved data cannot be read
 */
export async function buildBackup() {
  if (store.getStatus().level === 'unreadable') throw new Error('SAVED DATA COULD NOT BE READ');
  const { cases, seance, profile, hunt, endings } = store.getState();
  const tapes = (await readAllTapes()).map(({ data, ...details }) => ({ ...details, audio: toBase64(data) }));
  return JSON.stringify({
    app: schema.APP_ID,
    appVersion: schema.APP_VERSION,
    schemaVersion: schema.SCHEMA_VERSION,
    exported: new Date().toISOString(),
    data: { cases, seance, profile, hunt, endings, tapes },
  });
}

/**
 * Checks a backup file.
 *
 * @param {string} text
 * @returns {{ record: AppState, tapes: Tape[] }}
 * @throws {Error} with a message that can be shown to the user
 */
function readBackup(text) {
  if (text.length > MAX_FILE_CHARS) throw new Error('FILE TOO LARGE');
  let file;
  try {
    file = JSON.parse(text, schema.safeReviver);
  } catch {
    throw new Error('NOT A VALID BACKUP FILE');
  }
  if (!schema.isObject(file) || file.app !== schema.APP_ID) throw new Error('NOT AN AETHER VOX BACKUP');
  if (!Number.isInteger(file.schemaVersion) || file.schemaVersion < 1)
    throw new Error('NOT A VALID BACKUP FILE');
  if (file.schemaVersion > schema.SCHEMA_VERSION)
    throw new Error('BACKUP IS NEWER: UPDATE THE APP, THEN IMPORT AGAIN');
  if (!schema.isObject(file.data) || !Array.isArray(file.data.cases))
    throw new Error('BACKUP HAS NO CASE DATA');

  /** @type {any} not checked yet */
  const data = schema.migrate({ ...file.data, schemaVersion: file.schemaVersion });
  const rawTapes = Array.isArray(data.tapes) ? data.tapes.slice(0, schema.LIMITS.tapes) : [];
  /** @type {Tape[]} */
  const tapes = rawTapes
    .map((/** @type {any} */ t) => schema.hydrateTape({ ...t, data: fromBase64(t?.audio) }))
    .filter(Boolean);
  return { record: schema.hydrate(data), tapes };
}

/**
 * Puts record and tapes in place and saves them.
 *
 * @param {AppState} record
 * @param {Tape[]} tapes
 * @returns {Promise<boolean>} false when they could not be saved
 */
async function apply(record, tapes) {
  store.replaceState({ ...record, _saved: Date.now() });
  const tapesSaved = await replaceTapes(tapes).then(
    () => true,
    () => false,
  );
  await store.flush();
  return tapesSaved && store.getStatus().level !== 'failed';
}

/**
 * Replaces the case files, script and tapes with a backup's. If anything fails, nothing changes.
 *
 * @param {string} text the backup file
 * @returns {Promise<number>} how many cases it held
 * @throws {Error} with a message that can be shown to the user
 */
export async function importBackup(text) {
  const { record, tapes } = readBackup(text);
  const current = store.getState();
  const before = { state: current, tapes: await readAllTapes() };
  const next = {
    ...current,
    cases: record.cases,
    seance: record.seance,
    profile: record.profile.name ? record.profile : current.profile,
    hunt: record.hunt ?? current.hunt, // backups from before 1.2.0 have none
    endings: [...new Set([...current.endings, ...record.endings])], // a collection only grows
    casesSinceBackup: 0,
  };
  if (!(await apply(next, tapes))) {
    await apply(before.state, before.tapes);
    throw new Error('COULD NOT SAVE: BACKUP NOT APPLIED');
  }
  beforeImport = before;
  return record.cases.length;
}

/**
 * Whether undoImport() has something to bring back.
 *
 * @returns {boolean}
 */
export const canUndoImport = () => beforeImport !== null;

/**
 * Brings back what was there before the last import.
 *
 * @returns {Promise<void>}
 * @throws {Error} when it cannot be saved; it can be tried again
 */
export async function undoImport() {
  if (!beforeImport) return;
  const { state, tapes } = beforeImport;
  if (!(await apply(state, tapes))) throw new Error('COULD NOT UNDO · FREE SOME SPACE, THEN TRY AGAIN');
  beforeImport = null;
}

/**
 * Permanently deletes everything this app saved on the device. The app itself stays installed.
 *
 * @returns {Promise<void>}
 * @throws {Error} when something could not be deleted
 */
export async function eraseAll() {
  store.cancelPendingSave();
  await store.settled();
  beforeImport = null;
  db.clearMirror();
  if (!(await db.isBlocked())) await db.clearRecord();
  await replaceTapes([]);
  store.replaceState(schema.BLANK());
  tellOtherTabs({ erased: true });
}
