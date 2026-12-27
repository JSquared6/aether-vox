/** Any part of the app may use this. A random number in a range written as [min, max]. */
export const randomIn = ([min, max]) => min + Math.random() * (max - min);
