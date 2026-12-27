import { useRef } from 'react';

const LONG_PRESS_MS = 700;
const DOUBLE_TAP_MS = 380;

/** Props that call `onLongPress` when an element is pressed and held. */
export function useLongPress(onLongPress) {
  const timer = useRef(null);
  const cancel = () => clearTimeout(timer.current);
  return {
    onPointerDown: () => {
      cancel();
      timer.current = setTimeout(onLongPress, LONG_PRESS_MS);
    },
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
    onContextMenu: (event) => event.preventDefault(), // Android opens a menu on long press
  };
}

/** A click handler that calls `onDoubleTap` on the second of two quick taps. */
export function useDoubleTap(onDoubleTap) {
  const lastTap = useRef(0);
  return () => {
    const now = Date.now();
    const isDouble = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = isDouble ? 0 : now;
    if (isDouble) onDoubleTap();
  };
}
