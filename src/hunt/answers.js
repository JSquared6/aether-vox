/**
 * Decides whether what a player typed counts as the answer.
 *
 * @module
 */

const FILLER = new Set([
  'the',
  'a',
  'an',
  'my',
  'your',
  'our',
  'in',
  'on',
  'at',
  'it',
  'its',
  'is',
  'to',
  'i',
  'think',
]);

/** Typing mistakes forgiven, by the length of the answer. Short words must be right: "bed" is not "red". */
const FORGIVEN = [
  { fromLetters: 8, mistakes: 2 },
  { fromLetters: 5, mistakes: 1 },
  { fromLetters: 0, mistakes: 0 },
];

/**
 * Leaves only what matters in an answer: "My Fridges!" becomes "fridge".
 *
 * @param {string} text
 * @returns {string}
 */
export function simplify(text) {
  return text
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .split(/\s+/)
    .filter((word) => word && !FILLER.has(word))
    .map((word) => word.replace(/s$/, ''))
    .join(' ');
}

/**
 * How many letters must be added, dropped, changed or swapped with a neighbour to turn `a` into `b`.
 *
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function typingMistakes(a, b) {
  /** @type {number[]} */
  let beforePrevious = [];
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const row = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const changed = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      const swapped = i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1];
      const viaSwap = swapped ? beforePrevious[j - 2] + 1 : Infinity;
      row.push(Math.min(changed, previous[j] + 1, row[j - 1] + 1, viaSwap));
    }
    beforePrevious = previous;
    previous = row;
  }
  return previous[b.length];
}

/**
 * True when `guess` is one of `answers`, contains one as a whole word, or is a small typing mistake away.
 *
 * @param {string} guess
 * @param {string[]} answers
 * @returns {boolean}
 */
export function isAnswer(guess, answers) {
  const typed = simplify(guess);
  if (!typed) return false;
  return answers.map(simplify).some((answer) => {
    if (` ${typed} `.includes(` ${answer} `)) return true;
    const mistakes = FORGIVEN.find(({ fromLetters }) => answer.length >= fromLetters)?.mistakes ?? 0;
    return typingMistakes(typed, answer) <= mistakes;
  });
}

/**
 * For messages and names: only capitals, spaces and punctuation are forgiven.
 *
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export const isSameText = (a, b) => {
  /**
   * Only the letters, all small.
   *
   * @param {string} text
   */
  const letters = (text) => text.toLowerCase().replace(/[^a-z]/g, '');
  return letters(a) === letters(b);
};
