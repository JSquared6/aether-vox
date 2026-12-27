/**
 * The shape of everything the app saves, and the checks every saved or imported value must pass.
 *
 * To add a saved field: follow "Save something new" in docs/HOW-TO.md.
 * A field missing from hydrate() disappears on the next reload, on purpose.
 *
 * @module
 */

/**
 * @typedef {object} CaseFile
 * One written-up investigation.
 * @property {string} id
 * @property {number} ts date and time, in ms
 * @property {number} peak highest reading, in milligauss
 * @property {string} spirit
 * @property {string} notes
 * @property {string} by the investigator's name
 * @property {string} tapeId the tape attached as evidence, or ''
 */
/**
 * @typedef {{ date?: string, peak?: string, spirit?: string, notes?: string, tapeId?: string }} CaseDraft
 * What was typed into an unfinished case, as text. Fields nobody touched are missing.
 */
/**
 * @typedef {object} Tape
 * One recording.
 * @property {string} id
 * @property {number} ts when it was recorded, in ms
 * @property {number} dur length in seconds
 * @property {string} mime the audio's format, such as "audio/webm"
 * @property {ArrayBuffer} data the audio file
 * @property {string} category one of TAPE_CATEGORIES
 * @property {string} grade one of TAPE_GRADES
 * @property {string} title
 */
/**
 * @typedef {object} Settings
 * What the user can switch, and a few things to remember about them.
 * @property {boolean} sound
 * @property {boolean} haptics vibration
 * @property {boolean} keepAwake keep the screen on while the unit is on
 * @property {boolean} flashing flashing and shaking in the haunting
 * @property {boolean} cameraLight lets the flashing use the camera light
 * @property {number} installDismissed when the Install button was last used or dismissed, in ms
 * @property {boolean} landingSeen the first page has been seen
 * @property {boolean} tourDone the walkthrough has been finished or skipped
 */
/**
 * @typedef {object} SavedHunt
 * A game of The Hunt. The rules are in hunt/engine.js.
 * @property {string} phase what the player is doing: fork, riddle, encounter, choose, aftermath, name, finale or ending
 * @property {string} ghost its id
 * @property {number[]} order which letter of the ghost's name each clue is worth
 * @property {number} clue clues finished so far
 * @property {number[]} won the clues whose letter was won
 * @property {number} trust what the ghost thinks of the player: above 0 is good
 * @property {string[]} items keys of ITEMS that the player carries
 * @property {string[]} trails the ids of the two places offered at a fork
 * @property {string} place the id of the place to find, or ''
 * @property {number} misses wrong answers to this riddle
 * @property {string[]} visited ids of the places asked about so far
 * @property {string} encounter the id of the present or last encounter
 * @property {boolean | null} passed how its task went; null when it had none
 * @property {number} choice which of its choices was taken
 * @property {string[]} met ids of all encounters so far
 * @property {string[]} metLastTime the same for the hunt before this one
 * @property {number} nameMisses wrong names
 * @property {boolean} named the player said the right name
 * @property {string} ending a key of ENDINGS, or ''
 */
/**
 * @typedef {object} AppState
 * Everything the app saves, apart from the tapes.
 * @property {number} schemaVersion
 * @property {CaseFile[]} cases
 * @property {CaseDraft} caseDraft not in backups
 * @property {string[]} seance phrases the Spirit Box says next
 * @property {{ name: string }} profile
 * @property {Settings} settings
 * @property {SavedHunt | null} hunt the hunt being played
 * @property {string[]} endings endings found, such as "hollis:freed"
 * @property {number} lastBackup in ms
 * @property {number} casesSinceBackup
 * @property {string} lastSeenVersion drives the "What's new" screen
 * @property {number} _saved when this record was last changed, in ms; the newer of two copies wins
 */

/** The app's name in backup files. */
export const APP_ID = 'aether-vox';
/** The version in package.json, or 'test' in unit tests. */
export const APP_VERSION = typeof __APP_VERSION__ === 'undefined' ? 'test' : __APP_VERSION__; // set in vite.config.js
/** Raise this when the shape of existing data changes, and add a step to MIGRATIONS. */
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
  huntSteps: 100, // counters and lists inside a hunt
  endings: 500,
};

/** The largest time a JavaScript Date can hold, in ms. */
const MAX_TIMESTAMP_MS = 8.64e15;

/** What a tape can be sorted into. */
export const TAPE_CATEGORIES = ['unsorted', 'voice', 'whisper', 'knock', 'footsteps', 'static'];
/** EVP convention: A = clear voice, B = fairly clear, C = faint. '' = not graded. */
export const TAPE_GRADES = ['', 'A', 'B', 'C'];

/**
 * MIGRATIONS[n] upgrades the main record (not the tapes) from schema n to n + 1. Only add or reshape fields;
 * never drop history. Tapes have no versions: give a new tape field a default in hydrateTape().
 * Example, when SCHEMA_VERSION becomes 2: MIGRATIONS[1] = (old) => ({ ...old, newField: [] })
 *
 * @type {Record<number, (old: any) => any>}
 */
export const MIGRATIONS = {};

/**
 * A brand-new, empty record.
 *
 * @returns {AppState}
 */
export const BLANK = () => ({
  schemaVersion: SCHEMA_VERSION,
  cases: [], // investigations, newest first
  caseDraft: {}, // what was typed into an unfinished case; not in backups
  seance: [], // phrases the Spirit Box says next
  profile: { name: '' },
  settings: {
    sound: true,
    haptics: true,
    keepAwake: true,
    flashing: true, // Stage 3 strobe
    cameraLight: false, // lets the strobe use the camera light
    installDismissed: 0, // when the Install button was last used or dismissed (ms)
    landingSeen: false,
    tourDone: false,
  },
  hunt: null, // the hunt being played, see hunt/engine.js
  endings: [], // endings found, such as 'hollis:freed'
  lastBackup: 0, // ms
  casesSinceBackup: 0,
  lastSeenVersion: '', // drives the "What's new" screen
  _saved: 0, // when this record was last changed (ms); the newer of two copies wins
});

/**
 * Whether something is a plain { ... } object: not null, not a list.
 *
 * @param {unknown} value
 * @returns {value is Record<string, any>}
 */
export const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
/**
 * Whether something is raw audio. Works for buffers from another window too.
 *
 * @param {unknown} value
 * @returns {value is ArrayBuffer}
 */
const isArrayBuffer = (value) => Object.prototype.toString.call(value) === '[object ArrayBuffer]';

/**
 * The value if it is text, cut to a maximum length; otherwise ''.
 *
 * @param {unknown} value
 * @param {number} maxChars
 * @returns {string}
 */
export const asText = (value, maxChars) => (typeof value === 'string' ? value.slice(0, maxChars) : '');
/**
 * The value if it is true or false; otherwise the fallback.
 *
 * @template {boolean | null} F
 * @param {unknown} value
 * @param {F} fallback
 * @returns {boolean | F}
 */
const asFlag = (value, fallback) => (typeof value === 'boolean' ? value : fallback);
/**
 * The value if it is a number, moved between the limits; otherwise the fallback.
 *
 * @template {number | null} F
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {F} fallback
 * @returns {number | F}
 */
const asNumber = (value, min, max, fallback) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
/**
 * The value if it is a time in ms; otherwise the fallback.
 *
 * @param {unknown} value
 * @param {number} [fallback]
 * @returns {number}
 */
export const asTimestamp = (value, fallback = 0) => asNumber(value, 0, MAX_TIMESTAMP_MS, fallback);

const RANDOM_BASE = 36;
/**
 * A unique id such as "case-1798402087044-k3f9x2".
 *
 * @param {string} prefix
 * @returns {string}
 */
export const newId = (prefix) => `${prefix}-${Date.now()}-${Math.random().toString(RANDOM_BASE).slice(2)}`;

/**
 * JSON.parse reviver that drops keys able to tamper with object prototypes.
 *
 * @param {string} key
 * @param {unknown} value
 * @returns {unknown}
 */
export const safeReviver = (key, value) =>
  key === '__proto__' || key === 'constructor' || key === 'prototype' ? undefined : value;

/**
 * Checks a case file.
 *
 * @param {unknown} raw
 * @returns {CaseFile | null} null when it has no usable date
 */
export function hydrateCase(raw) {
  if (!isObject(raw)) return null;
  const ts = asNumber(raw.ts, -MAX_TIMESTAMP_MS, MAX_TIMESTAMP_MS, null); // negative: before 1970
  if (ts === null) return null;
  const peak = asNumber(raw.peak, 0, LIMITS.peakMilligauss, 0);
  return {
    id: asText(raw.id, LIMITS.idChars) || newId('case'),
    ts,
    peak: Number(peak.toFixed(1)),
    spirit: asText(raw.spirit, LIMITS.spiritChars),
    notes: asText(raw.notes, LIMITS.notesChars),
    by: asText(raw.by, LIMITS.nameChars),
    tapeId: asText(raw.tapeId, LIMITS.idChars), // evidence; '' when there is none
  };
}

/**
 * Checks a tape.
 *
 * @param {unknown} raw
 * @returns {Tape | null} null when it holds no usable audio
 */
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

const DRAFT_LIMITS = {
  date: LIMITS.idChars,
  peak: LIMITS.idChars,
  spirit: LIMITS.spiritChars,
  notes: LIMITS.notesChars,
  tapeId: LIMITS.idChars,
};
/**
 * Keeps only the fields that were typed: a missing one is filled in by the form.
 *
 * @param {unknown} raw
 * @returns {CaseDraft}
 */
export const hydrateDraft = (raw) =>
  Object.fromEntries(
    Object.entries(DRAFT_LIMITS)
      .map(([field, maxChars]) => [field, isObject(raw) ? raw[field] : undefined, maxChars])
      .filter(([, text]) => typeof text === 'string')
      .map(([field, text, maxChars]) => [field, asText(text, maxChars)]),
  );

/**
 * Checks the case files: drops the unusable ones, doubles and any beyond the limit.
 *
 * @param {unknown} rawCases
 * @returns {CaseFile[]}
 */
function hydrateCases(rawCases) {
  if (!Array.isArray(rawCases)) return [];
  const byId = new Map();
  for (const raw of rawCases) {
    const clean = hydrateCase(raw);
    if (clean && !byId.has(clean.id) && byId.size < LIMITS.cases) byId.set(clean.id, clean);
  }
  return [...byId.values()];
}

/**
 * Checks the Séance Script: drops empty lines and any beyond the limit.
 *
 * @param {unknown} rawLines
 * @returns {string[]}
 */
export function hydrateSeance(rawLines) {
  if (!Array.isArray(rawLines)) return [];
  return rawLines
    .map((line) => asText(line, LIMITS.seanceChars).trim())
    .filter(Boolean)
    .slice(0, LIMITS.seanceLines);
}

/**
 * A list of short texts such as ids. Anything else in it becomes ''.
 *
 * @param {unknown} value
 * @param {number} maxItems
 * @returns {string[]}
 */
const asTextList = (value, maxItems) =>
  Array.isArray(value) ? value.slice(0, maxItems).map((item) => asText(item, LIMITS.idChars)) : [];
/**
 * A whole number from 0 up; otherwise 0.
 *
 * @param {unknown} value
 * @returns {number}
 */
const asCount = (value) => Math.floor(asNumber(value, 0, LIMITS.huntSteps, 0));
/**
 * A list of whole numbers.
 *
 * @param {unknown} value
 * @returns {number[]}
 */
const asCounts = (value) => (Array.isArray(value) ? value.slice(0, LIMITS.huntSteps).map(asCount) : []);

/**
 * Checks the types in a saved hunt. Whether it can be played on is up to resume() in hunt/engine.js.
 *
 * @param {unknown} raw
 * @returns {SavedHunt | null}
 */
export function hydrateHunt(raw) {
  if (!isObject(raw)) return null;
  return {
    ghost: asText(raw.ghost, LIMITS.idChars),
    order: asCounts(raw.order),
    clue: asCount(raw.clue),
    won: asCounts(raw.won),
    trust: asNumber(raw.trust, -LIMITS.huntSteps, LIMITS.huntSteps, 0),
    items: asTextList(raw.items, LIMITS.huntSteps),
    visited: asTextList(raw.visited, LIMITS.huntSteps),
    met: asTextList(raw.met, LIMITS.huntSteps),
    metLastTime: asTextList(raw.metLastTime, LIMITS.huntSteps),
    encounter: asText(raw.encounter, LIMITS.idChars),
    passed: asFlag(raw.passed, null),
    choice: asCount(raw.choice),
    nameMisses: asCount(raw.nameMisses),
    named: asFlag(raw.named, false),
    ending: asText(raw.ending, LIMITS.idChars),
    phase: asText(raw.phase, LIMITS.idChars),
    trails: asTextList(raw.trails, LIMITS.huntSteps),
    place: asText(raw.place, LIMITS.idChars),
    misses: asCount(raw.misses),
  };
}

/**
 * Checks the settings. A missing or odd one gets its default.
 *
 * @param {unknown} raw
 * @param {Settings} defaults
 * @returns {Settings}
 */
function hydrateSettings(raw, defaults) {
  if (!isObject(raw)) return defaults;
  return {
    sound: asFlag(raw.sound, defaults.sound),
    haptics: asFlag(raw.haptics, defaults.haptics),
    keepAwake: asFlag(raw.keepAwake, defaults.keepAwake),
    flashing: asFlag(raw.flashing, defaults.flashing),
    cameraLight: asFlag(raw.cameraLight, defaults.cameraLight),
    installDismissed: asTimestamp(raw.installDismissed),
    landingSeen: asFlag(raw.landingSeen, defaults.landingSeen),
    tourDone: asFlag(raw.tourDone, defaults.tourDone),
  };
}

/**
 * The only door into the app's state: builds a fresh record and copies each known field after checking it.
 *
 * @param {unknown} raw
 * @returns {AppState}
 */
export function hydrate(raw) {
  const blank = BLANK();
  if (!isObject(raw)) return blank;
  return {
    ...blank,
    cases: hydrateCases(raw.cases),
    caseDraft: hydrateDraft(raw.caseDraft),
    seance: hydrateSeance(raw.seance),
    profile: { name: asText(raw.profile?.name, LIMITS.nameChars).trim() },
    settings: hydrateSettings(raw.settings, blank.settings),
    hunt: hydrateHunt(raw.hunt),
    endings: [...new Set(asTextList(raw.endings, LIMITS.endings))].filter(Boolean),
    lastBackup: asTimestamp(raw.lastBackup),
    casesSinceBackup: Math.floor(asNumber(raw.casesSinceBackup, 0, Number.MAX_SAFE_INTEGER, 0)),
    lastSeenVersion: asText(raw.lastSeenVersion, LIMITS.versionChars),
    _saved: asTimestamp(raw._saved),
  };
}

/**
 * Upgrades older saved data step by step to the current schema.
 *
 * @param {unknown} raw
 * @returns {unknown} still to be checked by hydrate()
 */
export function migrate(raw) {
  if (!isObject(raw)) return raw;
  let data = raw;
  let version = Number.isInteger(raw.schemaVersion) && raw.schemaVersion > 0 ? raw.schemaVersion : 1;
  for (; version < SCHEMA_VERSION; version += 1) data = MIGRATIONS[version](data);
  return data;
}
