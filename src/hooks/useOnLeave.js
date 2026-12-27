import { useEffect, useRef } from 'react';

/** Runs the latest `action` when the component disappears, however that happens: a button, Back or Escape. */
export function useOnLeave(action) {
  const latest = useRef(action);
  useEffect(() => {
    latest.current = action;
  });
  useEffect(() => () => latest.current(), []);
}
