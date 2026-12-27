import { useState } from 'react';

/**
 * Unsaved typing by key, kept until it is saved or the app is closed.
 *
 * @type {Map<string, any>}
 */
const drafts = new Map(); // kept until saved or the app is closed

/**
 * Like useState, but unsaved typing survives closing the screen, including with Back.
 *
 * @template V
 * @param {string} key a different one for every form
 * @param {V} initial
 * @param {(value: V) => void} [save] called with every new value, to keep it even when the app is closed
 * @returns {[value: V, setValue: (next: V) => void, forget: (next: V) => void]} call forget(next) after saving: it
 *   drops the draft and shows `next`
 */
export function useDraft(key, initial, save = () => {}) {
  const [value, setValue] = useState(() => drafts.get(key) ?? initial);
  /** @param {V} next */
  const change = (next) => {
    drafts.set(key, next);
    setValue(next);
    save(next);
  };
  /** @param {V} next */
  const forget = (next) => {
    drafts.delete(key);
    setValue(next);
    save(next);
  };
  return [value, change, forget];
}
