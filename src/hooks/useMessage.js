import { useCallback, useEffect, useRef, useState } from 'react';

const SHOW_MS = 4500;

/** A short message that clears itself. Returns [message or null, say(text, showMs)]. */
export function useMessage() {
  const [message, setMessage] = useState(null);
  const timer = useRef(null);
  const say = useCallback((text, showMs = SHOW_MS) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(setMessage, showMs, null);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [message, say];
}
