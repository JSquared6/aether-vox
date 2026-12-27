import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * @typedef {(text: string | null, showMs?: number) => void} Say
 * Shows a short message on the status line, or on top of the open screen. null clears it.
 */

const SHOW_MS = 4500;

/**
 * A short message that clears itself.
 *
 * @param {string | null} [place] the open screen, if any: a message is only shown on the screen where it was said
 * @returns {[message: string | null, say: Say]}
 */
export function useMessage(place = null) {
  const [said, setSaid] = useState({ text: /** @type {string | null} */ (null), place });
  /** @type {React.RefObject<ReturnType<typeof setTimeout> | undefined>} */
  const timer = useRef(undefined);
  const placeNow = useRef(place);
  useLayoutEffect(() => {
    placeNow.current = place;
  }, [place]);
  /** @type {Say} */
  const say = useCallback((text, showMs = SHOW_MS) => {
    clearTimeout(timer.current);
    setSaid({ text, place: placeNow.current });
    timer.current = setTimeout(setSaid, showMs, { text: null, place: null });
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [said.place === place ? said.text : null, say];
}
