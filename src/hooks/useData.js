import { useEffect, useState, useSyncExternalStore } from 'react';
import * as data from '../data/index.js';

/** @import { Tape } from '../data/schema.js' */

/**
 * The saved state; the component re-renders whenever it changes. Change it through data/, never directly.
 *
 * @returns {import('../data/schema.js').AppState}
 */
export const useSavedState = () => useSyncExternalStore(data.subscribe, data.getState);

/**
 * Every saved tape, newest first.
 *
 * @returns {Tape[]}
 */
export function useTapes() {
  const [tapes, setTapes] = useState(/** @type {Tape[]} */ ([]));
  useEffect(() => {
    const refresh = () => data.listTapes().then(setTapes);
    refresh();
    return data.subscribeTapes(refresh);
  }, []);
  return tapes;
}

/**
 * Save trouble, if there is any.
 *
 * @returns {import('../data/store.js').SaveStatus | null} null when all is well
 */
export function useSaveTrouble() {
  const status = useSyncExternalStore(data.onStatus, data.getStatus);
  return status.level === 'ok' ? null : status;
}
