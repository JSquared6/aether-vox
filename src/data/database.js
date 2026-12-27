/**
 * Raw access to the browser's two stores. No app rules live here.
 *  - IndexedDB: the main record and the tapes' audio.
 *  - localStorage: a full copy of the main record (without the tapes), for browsers that block IndexedDB and for
 *    saves made while the page is closing.
 *
 * @module
 */
/** @import { AppState, Tape } from './schema.js' */
import { safeReviver } from './schema.js';

// Frozen once shipped: renaming any of these strands everybody's saved data.
const DB_NAME = 'aethervox-db';
const DB_VERSION = 1;
const RECORD_STORE = 'state';
const RECORD_KEY = 'state';
const TAPE_STORE = 'tapes';
/** The mirror's name in localStorage. */
export const MIRROR_KEY = 'aethervox-state';

// Older browsers report "storage full" with these numbers instead of a name.
const QUOTA_ERROR_CODES = [22, 1014];

/**
 * True when an error means the device is out of space.
 *
 * @param {any} error
 * @returns {boolean}
 */
export const isQuotaError = (error) =>
  Boolean(error) &&
  (error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    QUOTA_ERROR_CODES.includes(error.code));

/**
 * The open database, shared by every call.
 *
 * @type {Promise<IDBDatabase> | null}
 */
let connection = null;

/**
 * Opens the database, and creates its stores on a first visit.
 *
 * @returns {Promise<IDBDatabase>}
 */
function connect() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(RECORD_STORE)) db.createObjectStore(RECORD_STORE, { keyPath: 'key' });
      if (!db.objectStoreNames.contains(TAPE_STORE)) db.createObjectStore(TAPE_STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      const db = request.result;
      // Let another tab upgrade or delete the database instead of blocking it forever.
      db.onversionchange = () => {
        db.close();
        connection = null;
      };
      db.onclose = () => {
        connection = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB blocked by another tab'));
  });
}

/**
 * The open database. Tries again next time when it cannot be opened.
 *
 * @returns {Promise<IDBDatabase>}
 */
function openDatabase() {
  if (!connection) {
    connection = connect();
    connection.catch(() => {
      connection = null; // try again next time
    });
  }
  return connection;
}

/** Lets go of the database, so that it can be deleted or upgraded. */
export function closeDatabase() {
  const closing = connection;
  connection = null;
  closing?.then((db) => db.close()).catch(() => {});
}

const POLICY_ERRORS = ['InvalidStateError', 'SecurityError'];

/**
 * True when the browser offers no IndexedDB at all, as in some private windows. Other faults do not count.
 *
 * @returns {Promise<boolean>}
 */
export async function isBlocked() {
  if (typeof indexedDB === 'undefined') return true;
  return openDatabase().then(
    () => false,
    (error) => POLICY_ERRORS.includes(error?.name),
  );
}

/**
 * Runs `work(store)` in one transaction and resolves with its request's result once it is safely stored.
 *
 * @param {string} storeName
 * @param {IDBTransactionMode} mode
 * @param {(store: IDBObjectStore) => IDBRequest | void} work
 * @returns {Promise<any>}
 */
async function transact(storeName, mode, work) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    /** @type {IDBRequest | void} */
    let request;
    try {
      request = work(tx.objectStore(storeName));
    } catch (error) {
      tx.abort(); // otherwise the steps before the error would still be saved
      reject(error);
      return;
    }
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

// ---------- main record ----------
/**
 * The main record as it was saved, not checked yet. Undefined on a first visit.
 *
 * @returns {Promise<unknown>}
 */
export const readRecord = async () =>
  (await transact(RECORD_STORE, 'readonly', (s) => s.get(RECORD_KEY)))?.value;
/**
 * Replaces the main record.
 *
 * @param {AppState} value
 * @returns {Promise<void>}
 */
export const writeRecord = (value) =>
  transact(RECORD_STORE, 'readwrite', (s) => s.put({ key: RECORD_KEY, value }));
/**
 * Deletes the main record.
 *
 * @returns {Promise<void>}
 */
export const clearRecord = () => transact(RECORD_STORE, 'readwrite', (s) => s.clear());

// ---------- mirror (synchronous) ----------
/**
 * The mirror's copy of the main record, not checked yet.
 *
 * @returns {any} undefined when there is none, or when it cannot be read
 */
export function readMirror() {
  try {
    const text = localStorage.getItem(MIRROR_KEY);
    return text ? JSON.parse(text, safeReviver) : undefined;
  } catch {
    return undefined; // blocked or damaged: the IndexedDB copy is used instead
  }
}
/**
 * Replaces the mirror's copy. Throws when it does not fit or storage is blocked.
 *
 * @param {AppState} value
 */
export const writeMirror = (value) => localStorage.setItem(MIRROR_KEY, JSON.stringify(value));
/** Deletes the mirror's copy. */
export function clearMirror() {
  try {
    localStorage.removeItem(MIRROR_KEY);
  } catch {
    // blocked storage holds nothing to erase
  }
}

// ---------- tapes ----------
/**
 * Every saved tape, not checked yet.
 *
 * @returns {Promise<unknown[]>}
 */
export const readTapes = () => transact(TAPE_STORE, 'readonly', (s) => s.getAll());
/**
 * Saves a tape, replacing one with the same id.
 *
 * @param {Tape} tape
 * @returns {Promise<void>}
 */
export const writeTape = (tape) => transact(TAPE_STORE, 'readwrite', (s) => s.put(tape));
/**
 * Deletes a tape. Does nothing when there is none with this id.
 *
 * @param {string} id
 * @returns {Promise<void>}
 */
export const deleteTape = (id) => transact(TAPE_STORE, 'readwrite', (s) => s.delete(id));

/**
 * Reads, changes and writes one tape in a single transaction, so quick edits cannot overwrite each other.
 *
 * @param {string} id
 * @param {(tape: any) => Tape | null} change null leaves the tape as it is
 * @returns {Promise<void>}
 */
export const changeTape = (id, change) =>
  transact(TAPE_STORE, 'readwrite', (store) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const changed = request.result && change(request.result);
      if (changed) store.put(changed);
    };
    return request;
  });

/**
 * Swaps the whole library in one transaction: all of it or none of it.
 *
 * @param {Tape[]} tapes
 * @returns {Promise<void>}
 */
export const replaceAllTapes = (tapes) =>
  transact(TAPE_STORE, 'readwrite', (store) => {
    store.clear();
    tapes.forEach((tape) => store.put(tape));
  });
