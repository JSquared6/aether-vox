import { useState } from 'react';

const drafts = new Map(); // kept until saved or the app is closed

/**
 * Like useState, but unsaved typing survives closing the screen, including with Back.
 * Returns [value, setValue, forget]. Call `forget(next)` after saving: it drops the draft and shows `next`.
 * `save`, if given, is called with every new value, to keep it even when the app is closed.
 */
export function useDraft(key, initial, save = () => {}) {
  const [value, setValue] = useState(() => drafts.get(key) ?? initial);
  const change = (next) => {
    drafts.set(key, next);
    setValue(next);
    save(next);
  };
  const forget = (next) => {
    drafts.delete(key);
    setValue(next);
    save(next);
  };
  return [value, change, forget];
}
