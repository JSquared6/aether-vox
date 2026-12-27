// Release notes shown to people after they update ("What's new").
//
// How to release: docs/HOW-TO.md, "Release a new version". The newest entry must match package.json.
// People who already have the app see every entry newer than the version they last used.
//
// Entry fields:
//   version  string   "major.minor.patch", must match package.json for the newest entry
//   date     string   plain text, e.g. "2026-12-27"
//   title    string   one short line
//   items    string[] plain-language bullets for players, not developers
//   tour     optional list of { sel, title, text } to highlight new controls (sel is a CSS selector, see content/tour.js)

export const RELEASES = [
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

/** Splits "1.10.2" into [1, 10, 2]. Missing or odd parts count as 0. */
const parts = (version) => version.split('.').map((part) => Number(part) || 0);

/** Returns a positive number when version `a` is newer than `b`, negative when older, 0 when equal. */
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

/** Entries newer than `lastSeen`, newest first, a handful at most. '' means every version counts as new. */
export const entriesSince = (lastSeen) =>
  RELEASES.filter((release) => compareVersions(release.version, lastSeen) > 0).slice(0, MAX_SHOWN);
