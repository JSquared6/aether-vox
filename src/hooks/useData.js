import { useEffect, useState, useSyncExternalStore } from 'react';
import * as data from '../data/index.js';

/** The saved state; the component re-renders whenever it changes. Change it through data/, never directly. */
export const useSavedState = () => useSyncExternalStore(data.subscribe, data.getState);

/** Every saved tape, newest first. */
export function useTapes() {
  const [tapes, setTapes] = useState([]);
  useEffect(() => {
    const refresh = () => data.listTapes().then(setTapes);
    refresh();
    return data.subscribeTapes(refresh);
  }, []);
  return tapes;
}

/** Save trouble: null when all is well, otherwise { level, quota }. */
export function useSaveTrouble() {
  const status = useSyncExternalStore(data.onStatus, data.getStatus);
  return status.level === 'ok' ? null : status;
}
