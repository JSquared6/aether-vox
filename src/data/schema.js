/**
 * The shape of everything the app saves, and the checks every saved or imported value must pass.
 *
 * To add a saved field: follow "Save something new" in docs/HOW-TO.md.
 * A field missing from hydrate() disappears on the next reload, on purpose.
 */
export const APP_ID = 'aether-vox';
export const APP_VERSION = typeof __APP_VERSION__ === 'undefined' ? 'test' : __APP_VERSION__; // set in vite.config.js
export const SCHEMA_VERSION = 1;

/** Limits on saved data. Text lengths are in characters. */
export const LIMITS = {
  cases: 2000,
  seanceLines: 50,
  tapes: 60,
  idChars: 64,
  nameChars: 40,
  spiritChars: 80,
  notesChars: 4000,
  seanceChars: 120,
  titleChars: 60,
  mimeChars: 60,
  versionChars: 20,
  peakMilligauss: 99.9,
  tapeSeconds: 120,
  tapeBytes: 4 * 1024 * 1024,
};

/** The largest time a JavaScript Date can hold, in ms. */
const MAX_TIMESTAMP_MS = 8.64e15;

export const TAPE_CATEGORIES = ['unsorted', 'voice', 'whisper', 'knock', 'footsteps', 'static'];
/** EVP convention: A = clear voice, B = fairly clear, C = faint. '' = not graded. */
export const TAPE_GRADES = ['', 'A', 'B', 'C'];

/**
 * MIGRATIONS[n] upgrades the main record (not the tapes) from schema n to n + 1. Only add or reshape fields;
 * never drop history. Tapes have no versions: give a new tape field a default in hydrateTape().
 * Example, when SCHEMA_VERSION becomes 2: MIGRATIONS[1] = (old) => ({ ...old, newField: [] })
 */
export const MIGRATIONS = {};

/** A brand-new, empty record. */
export const BLANK = () => ({
  schemaVersion: SCHEMA_VERSION,
  cases: [], // investigations, newest first
  seance: [], // phrases the Spirit Box says next
  profile: { name: '' },
  settings: {
    sound: true,
    haptics: true,
    keepAwake: true,
    flashing: true, // Stage 3 strobe
    installDismissed: 0, // when the Install button was last used or dismissed (ms)
    landingSeen: false,
    tourDone: false,
  },
  lastBackup: 0, // ms
  casesSinceBackup: 0,
  lastSeenVersion: '', // drives the "What's new" screen
  _saved: 0, // when this record was last changed (ms); the newer of two copies wins
});

export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isArrayBuffer = (value) => Object.prototype.toString.call(value) === '[object ArrayBuffer]';

export const asText = (value, maxChars) => (typeof value === 'string' ? value.slice(0, maxChars) : '');
const asFlag = (value, fallback) => (typeof value === 'boolean' ? value : fallback);
const asNumber = (value, min, max, fallback) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
export const asTimestamp = (value, fallback = 0) => asNumber(value, 0, MAX_TIMESTAMP_MS, fallback);

const RANDOM_BASE = 36;
/** A unique id such as "case-1798402087044-k3f9x2". */
export const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(RANDOM_BASE).slice(2)}`;

/** JSON.parse reviver that drops keys able to tamper with object prototypes. */
export const safeReviver = (key, value) =>
  key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value;

/** Returns a clean case file, or null when it has no usable date. */
export function hydrateCase(raw) {
  if (!isObject(raw)) return null;
  const ts = asTimestamp(raw.ts, null);
  if (ts === null) return null;
  const peak = asNumber(raw.peak, 0, LIMITS.peakMilligauss, 0);
  return {
    id: asText(raw.id, LIMITS.idChars) || newId('case'),
    ts,
    peak: Number(peak.toFixed(1)),
    spirit: asText(raw.spirit, LIMITS.spiritChars),
    notes: asText(raw.notes, LIMITS.notesChars),
    by: asText(raw.by, LIMITS.nameChars),
  };
}

/** Returns a clean tape, or null when it holds no usable audio. */
export function hydrateTape(raw) {
  if (!isObject(raw) || !isArrayBuffer(raw.data)) return null;
  if (raw.data.byteLength === 0 || raw.data.byteLength > LIMITS.tapeBytes) return null;
  return {
    id: asText(raw.id, LIMITS.idChars) || newId('tape'),
    ts: asTimestamp(raw.ts, Date.now()),
    dur: asNumber(raw.dur, 0, LIMITS.tapeSeconds, 0),
    mime: asText(raw.mime, LIMITS.mimeChars),
    data: raw.data,
    category: TAPE_CATEGORIES.includes(raw.category) ? raw.category : 'unsorted',
    grade: TAPE_GRADES.includes(raw.grade) ? raw.grade : '',
    title: asText(raw.title, LIMITS.titleChars),
  };
}

function hydrateCases(rawCases) {
  if (!Array.isArray(rawCases)) return [];
  const byId = new Map();
  for (const raw of rawCases) {
    const clean = hydrateCase(raw);
    if (clean && !byId.has(clean.id) && byId.size < LIMITS.cases) byId.set(clean.id, clean);
  }
  return [...byId.values()];
}

export function hydrateSeance(rawLines) {
  if (!Array.isArray(rawLines)) return [];
  return rawLines
    .map((line) => asText(line, LIMITS.seanceChars).trim())
    .filter(Boolean)
    .slice(0, LIMITS.seanceLines);
}

function hydrateSettings(raw, defaults) {
  if (!isObject(raw)) return defaults;
  return {
    sound: asFlag(raw.sound, defaults.sound),
    haptics: asFlag(raw.haptics, defaults.haptics),
    keepAwake: asFlag(raw.keepAwake, defaults.keepAwake),
    flashing: asFlag(raw.flashing, defaults.flashing),
    installDismissed: asTimestamp(raw.installDismissed),
    landingSeen: asFlag(raw.landingSeen, defaults.landingSeen),
    tourDone: asFlag(raw.tourDone, defaults.tourDone),
  };
}

/** The only door into the app's state: builds a fresh record and copies each known field after checking it. */
export function hydrate(raw) {
  const blank = BLANK();
  if (!isObject(raw)) return blank;
  return {
    ...blank,
    cases: hydrateCases(raw.cases),
    seance: hydrateSeance(raw.seance),
    profile: { name: asText(raw.profile?.name, LIMITS.nameChars).trim() },
    settings: hydrateSettings(raw.settings, blank.settings),
    lastBackup: asTimestamp(raw.lastBackup),
    casesSinceBackup: Math.floor(asNumber(raw.casesSinceBackup, 0, Number.MAX_SAFE_INTEGER, 0)),
    lastSeenVersion: asText(raw.lastSeenVersion, LIMITS.versionChars),
    _saved: asTimestamp(raw._saved),
  };
}

/** Upgrades older saved data step by step to the current schema. */
export function migrate(raw) {
  if (!isObject(raw)) return raw;
  let data = raw;
  let version = Number.isInteger(raw.schemaVersion) && raw.schemaVersion > 0 ? raw.schemaVersion : 1;
  for (; version < SCHEMA_VERSION; version += 1) data = MIGRATIONS[version](data);
  return data;
}
