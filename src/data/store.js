/**
 * The app's saved state in memory, and the rules for saving it.
 * Change it only through update() or the operations below; screens re-render through subscribe().
 */
import * as db from './database.js';
import * as schema from './schema.js';
import { openChannel, tellOtherTabs } from './tabs.js';
import { tapesChanged } from './tapes.js';

const SAVE_DELAY_MS = 150; // groups quick edits into one write

let state = schema.BLANK();
let status = { level: 'ok', quota: false };
let saveTimer = null; // set while an edit is waiting to be written
let writes = Promise.resolve(); // IndexedDB writes run one after another
let persistenceAsked = false;
let syncStarted = false;
let loaded = false; // nothing is written before the saved data has been read, or a blank record could replace it
let unreadable = false; // the saved data could not be opened: never write over it

const stateListeners = new Set();
const statusListeners = new Set();

export const getState = () => state;
export function subscribe(listener) {
  stateListeners.add(listener);
  return () => stateListeners.delete(listener);
}
const announce = () => stateListeners.forEach((listener) => listener(state));

/**
 * Save health: { level, quota }.
 *  'ok'     saved
 *  'mirror' the main store is full, only the small mirror was saved
 *  'failed' nothing could be saved
 *  'unreadable' the saved data could not be opened; saving is off so that it is not lost
 */
export const getStatus = () => status;
export function onStatus(listener) {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}
function setStatus(next) {
  if (next.level === status.level && next.quota === status.quota) return;
  const previous = status;
  status = next;
  statusListeners.forEach((listener) => listener(next, previous));
}

/** Reads both copies and keeps the newer one. */
export async function load() {
  const main = await db.readRecord().catch(() => undefined); // blocked: fall back to the mirror
  const copies = [main, db.readMirror()].filter(schema.isObject);
  copies.sort((a, b) => schema.asTimestamp(b._saved) - schema.asTimestamp(a._saved));
  cancelPendingSave(); // an edit made while loading belonged to the blank record
  loaded = true;
  try {
    state = schema.hydrate(schema.migrate(copies[0]));
  } catch {
    unreadable = true;
    setStatus({ level: 'unreadable', quota: false });
  }
  announce();
  return state;
}

/**
 * Applies `change(draft)` and saves shortly after. The draft, its profile and its settings are new objects, so React
 * sees that something changed. Lists inside it must be replaced, not pushed to.
 */
export function update(change) {
  const draft = { ...state, profile: { ...state.profile }, settings: { ...state.settings } };
  change(draft);
  state = { ...draft, _saved: Date.now() };
  announce();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, SAVE_DELAY_MS);
}

/** Puts a whole new record in place (used by import and erase). The caller decides when to flush. */
export function replaceState(next) {
  cancelPendingSave();
  unreadable = false; // the user chose to start over or restore a backup
  state = next;
  announce();
}

export function cancelPendingSave() {
  clearTimeout(saveTimer);
  saveTimer = null;
}

/** Runs `write` and reports how it went instead of throwing. */
async function attempt(write) {
  try {
    await write();
    return { ok: true, quota: false };
  } catch (error) {
    return { ok: false, quota: db.isQuotaError(error) };
  }
}

function judgeSave(main, mirror) {
  if (main.ok) return { level: 'ok', quota: false };
  if (!mirror.ok) return { level: 'failed', quota: main.quota || mirror.quota };
  // Main store blocked (private browsing) but the mirror works: that is a normal, healthy setup.
  return main.quota ? { level: 'mirror', quota: true } : { level: 'ok', quota: false };
}

/** Saves now. Resolves when both stores have been tried. */
export function flush() {
  cancelPendingSave();
  if (!loaded || unreadable) return writes;
  const snapshot = JSON.parse(JSON.stringify(state));
  // attempt() starts the mirror write immediately. While a page is closing, the slower IndexedDB write
  // may never finish, but this one always does.
  const mirrorResult = attempt(() => db.writeMirror(snapshot));
  writes = writes.then(async () => {
    const main = await attempt(() => db.writeRecord(snapshot));
    setStatus(judgeSave(main, await mirrorResult));
    if (status.level !== 'failed') tellOtherTabs({ saved: snapshot._saved });
  });
  return writes;
}

/** Resolves once every write that has started is finished. */
export const settled = () => writes;

async function reloadIfNewer(savedAt) {
  const hasUnsavedEdits = saveTimer !== null;
  if (!hasUnsavedEdits && savedAt > state._saved) await load();
}

function onTabMessage(message) {
  if (message.tapes) tapesChanged();
  if (message.saved) reloadIfNewer(schema.asTimestamp(message.saved));
  if (message.erased) {
    cancelPendingSave();
    load();
    tapesChanged();
  }
}

/** Keeps tabs in step and saves pending edits when the app is hidden or closed. Safe to call twice. */
export function startSync() {
  if (syncStarted) return;
  syncStarted = true;
  openChannel(onTabMessage);
  window.addEventListener('storage', (event) => {
    if (event.key === db.MIRROR_KEY) reloadIfNewer(schema.asTimestamp(db.readMirror()?._saved));
  });
  const savePending = () => {
    if (saveTimer !== null) flush();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) savePending();
  });
  window.addEventListener('pagehide', savePending);
}

// ---------- operations ----------
/** Files a case. Returns false when it has no valid date or the files are full. */
export function addCase(raw) {
  const clean = schema.hydrateCase(raw);
  if (!clean || state.cases.length >= schema.LIMITS.cases) return false;
  update((s) => {
    s.cases = [clean, ...s.cases];
    s.casesSinceBackup += 1;
  });
  return true;
}
/** Replaces a filed case with a corrected one that has the same id. Returns false when it has no valid date. */
export function updateCase(raw) {
  const clean = schema.hydrateCase(raw);
  if (!clean) return false;
  update((s) => {
    s.cases = s.cases.map((c) => (c.id === clean.id ? clean : c));
  });
  return true;
}
/** Keeps what was typed into an unfinished case. */
export const setCaseDraft = (draft) =>
  update((s) => {
    s.caseDraft = schema.hydrateDraft(draft);
  });
export const removeCase = (id) =>
  update((s) => {
    s.cases = s.cases.filter((c) => c.id !== id);
  });
export const setName = (name) =>
  update((s) => {
    s.profile.name = schema.asText(name, schema.LIMITS.nameChars).trim();
  });
export const setSeance = (lines) =>
  update((s) => {
    s.seance = schema.hydrateSeance(lines);
  });
/** Takes the next Séance Script line off the list, or returns null when there is none. */
export function takeSeanceLine() {
  const [line, ...rest] = state.seance;
  if (line === undefined) return null;
  setSeance(rest);
  return line;
}
export const setSetting = (key, value) =>
  update((s) => {
    if (key in s.settings) s.settings[key] = value;
  });
export const setLastSeenVersion = (version) =>
  update((s) => {
    s.lastSeenVersion = schema.asText(version, schema.LIMITS.versionChars);
  });
/** Saves the hunt being played (see hunt/engine.js), or null when there is none. */
export const setHunt = (hunt) =>
  update((s) => {
    s.hunt = hunt;
  });
/** Adds an ending to those found, once. */
export const addEnding = (key) =>
  update((s) => {
    s.endings = [...new Set([...s.endings, key])];
  });
export const sortedCases = () => [...state.cases].sort((a, b) => b.ts - a.ts);

// ---------- device storage ----------
/** Asks the browser not to clear our data. Call after real user work; asks once per launch. */
export async function askPersistOnce() {
  if (persistenceAsked) return;
  persistenceAsked = true;
  try {
    if (!(await navigator.storage.persisted())) await navigator.storage.persist();
  } catch {
    // Older browsers have no such request. Installed apps are protected anyway.
  }
}

/** { persisted, usage, quota } in bytes; fields are undefined where the browser does not say. */
export async function storageInfo() {
  try {
    const { usage, quota } = await navigator.storage.estimate();
    return { persisted: await navigator.storage.persisted(), usage, quota };
  } catch {
    return {};
  }
}

/** Test helper: forgets everything held in memory. */
export function resetForTests() {
  cancelPendingSave();
  state = schema.BLANK();
  status = { level: 'ok', quota: false };
  writes = Promise.resolve();
  persistenceAsked = false;
  loaded = false;
  unreadable = false;
  db.closeDatabase();
}
