/**
 * A random number in a range. Any part of the app may use this.
 *
 * @param {number[]} range lowest and highest value, as [min, max]
 * @returns {number}
 */
export const randomIn = ([min, max]) => min + Math.random() * (max - min);
