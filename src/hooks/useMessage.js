import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

const SHOW_MS = 4500;

/**
 * A short message that clears itself. Returns [message or null, say(text, showMs)]; say(null) clears it.
 * `place` is the open screen, if any: a message is only shown on the screen where it was said.
 */
export function useMessage(place = null) {
  const [said, setSaid] = useState({ text: null, place });
  const timer = useRef(null);
  const placeNow = useRef(place);
  useLayoutEffect(() => {
    placeNow.current = place;
  }, [place]);
  const say = useCallback((text, showMs = SHOW_MS) => {
    clearTimeout(timer.current);
    setSaid({ text, place: placeNow.current });
    timer.current = setTimeout(setSaid, showMs, { text: null, place: null });
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [said.place === place ? said.text : null, say];
}
