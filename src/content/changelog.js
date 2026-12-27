/**
 * Release notes shown to people after they update ("What's new").
 *
 * How to release: docs/HOW-TO.md, "Release a new version". The newest entry must match package.json.
 * People who already have the app see every entry newer than the version they last used.
 *
 * @module
 */

/**
 * @typedef {object} Release
 * The notes of one version.
 * @property {string} version "major.minor.patch"; the newest must match package.json
 * @property {string} date plain text, such as "2026-12-27"
 * @property {string} title one short line
 * @property {string[]} items plain-language bullets for players, not developers
 * @property {import('./tour.js').TourStep[]} [tour] points at new controls: a "Show me" button appears
 */

/**
 * Release notes, newest first.
 *
 * @type {Release[]}
 */
export const RELEASES = [
  {
    version: '1.2.0',
    date: '2026-12-27',
    title: 'The Hunt',
    items: [
      'New: The Hunt. Solve riddles, find the places in your own home and win the name of a ghost.',
      'You choose which sign to follow and what to do, and your choices change the story.',
      '8 ghosts, 8 ways for it to end, and a count of the endings you have found.',
      'The Spirit Box knows over 140 names and words, and says them all before it repeats one.',
      'The needle now surges now and then, for no reason at all.',
      'Back now returns from editing a case to the list, and unfinished cases are kept when the app closes.',
      'Stop at any time. Your hunt is saved, and every finished one becomes a case file.',
    ],
    tour: [
      {
        sel: '[data-help="hunt"]',
        title: 'The Hunt',
        text: 'Start here. It takes about 15 minutes, and it is different every time.',
      },
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-27',
    title: 'Smoother investigating',
    items: [
      'The first walkthrough is shorter: 6 steps instead of 10.',
      'Opening a screen now ends any strange goings-on, so nothing startles you while you type.',
      'Spirit Box words now glow across the meter.',
      'Unfinished case notes keep up with the latest peak reading.',
      'You can edit filed cases and attach a tape as evidence.',
      'The camera light is now used only if you switch it on in Settings.',
      'Your saved cases and tapes are better protected.',
    ],
  },
  {
    version: '1.0.0',
    date: '2026-12-27',
    title: 'The first field unit',
    items: [
      'Analog EMF meter, reel-to-reel EVP recorder, Spirit Box and case files.',
      'Tape library with categories, EVP class grades and spectrograms.',
      'Works fully offline once installed.',
    ],
  },
];

/**
 * Splits "1.10.2" into [1, 10, 2]. Missing or odd parts count as 0.
 *
 * @param {string} version
 * @returns {number[]}
 */
const parts = (version) => version.split('.').map((part) => Number(part) || 0);

/**
 * Compares two versions.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number} positive when `a` is newer, negative when older, 0 when equal
 */
export function compareVersions(a, b) {
  const left = parts(a);
  const right = parts(b);
  const length = Math.max(left.length, right.length);
  for (let i = 0; i < length; i += 1) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

const MAX_SHOWN = 5;

/**
 * Entries newer than `lastSeen`, newest first, a handful at most. '' means every version counts as new.
 *
 * @param {string} lastSeen a version, such as "1.0.0"
 * @returns {Release[]}
 */
export const entriesSince = (lastSeen) =>
  RELEASES.filter((release) => compareVersions(release.version, lastSeen) > 0).slice(0, MAX_SHOWN);
