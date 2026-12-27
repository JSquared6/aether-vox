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
