/**
 * Raw access to the browser's two stores. No app rules live here.
 *  - IndexedDB: the main record and the tapes' audio.
 *  - localStorage: a full copy of the main record (without the tapes), for browsers that block IndexedDB and for
 *    saves made while the page is closing.
 */
import { safeReviver } from './schema.js';

// Frozen once shipped: renaming any of these strands everybody's saved data.
const DB_NAME = 'aethervox-db';
const DB_VERSION = 1;
const RECORD_STORE = 'state';
const RECORD_KEY = 'state';
const TAPE_STORE = 'tapes';
export const MIRROR_KEY = 'aethervox-state';

// Older browsers report "storage full" with these numbers instead of a name.
const QUOTA_ERROR_CODES = [22, 1014];

/** True when an error means the device is out of space. */
export const isQuotaError = (error) =>
  Boolean(error) &&
  (error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    QUOTA_ERROR_CODES.includes(error.code));

let connection = null; // Promise<IDBDatabase>, shared by every call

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

function openDatabase() {
  if (!connection) {
    connection = connect();
    connection.catch(() => {
      connection = null; // try again next time
    });
  }
  return connection;
}

export function closeDatabase() {
  const closing = connection;
  connection = null;
  closing?.then((db) => db.close()).catch(() => {});
}

const POLICY_ERRORS = ['InvalidStateError', 'SecurityError'];

/** True when the browser offers no IndexedDB at all, as in some private windows. Other faults do not count. */
export async function isBlocked() {
  if (typeof indexedDB === 'undefined') return true;
  return openDatabase().then(
    () => false,
    (error) => POLICY_ERRORS.includes(error?.name),
  );
}

/** Runs `work(store)` in one transaction and resolves with its request's result once it is safely stored. */
async function transact(storeName, mode, work) {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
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
export const readRecord = async () =>
  (await transact(RECORD_STORE, 'readonly', (s) => s.get(RECORD_KEY)))?.value;
export const writeRecord = (value) =>
  transact(RECORD_STORE, 'readwrite', (s) => s.put({ key: RECORD_KEY, value }));
export const clearRecord = () => transact(RECORD_STORE, 'readwrite', (s) => s.clear());

// ---------- mirror (synchronous) ----------
export function readMirror() {
  try {
    const text = localStorage.getItem(MIRROR_KEY);
    return text ? JSON.parse(text, safeReviver) : undefined;
  } catch {
    return undefined; // blocked or damaged: the IndexedDB copy is used instead
  }
}
export const writeMirror = (value) => localStorage.setItem(MIRROR_KEY, JSON.stringify(value));
export function clearMirror() {
  try {
    localStorage.removeItem(MIRROR_KEY);
  } catch {
    // blocked storage holds nothing to erase
  }
}

// ---------- tapes ----------
export const readTapes = () => transact(TAPE_STORE, 'readonly', (s) => s.getAll());
export const writeTape = (tape) => transact(TAPE_STORE, 'readwrite', (s) => s.put(tape));
export const deleteTape = (id) => transact(TAPE_STORE, 'readwrite', (s) => s.delete(id));

/** Reads, changes and writes one tape in a single transaction, so quick edits cannot overwrite each other. */
export const changeTape = (id, change) =>
  transact(TAPE_STORE, 'readwrite', (store) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const changed = request.result && change(request.result);
      if (changed) store.put(changed);
    };
    return request;
  });

/** Swaps the whole library in one transaction: all of it or none of it. */
export const replaceAllTapes = (tapes) =>
  transact(TAPE_STORE, 'readwrite', (store) => {
    store.clear();
    tapes.forEach((tape) => store.put(tape));
  });
