import { useRef } from 'react';

const LONG_PRESS_MS = 700;
const DOUBLE_TAP_MS = 380;
const PRESS_KEYS = [' ', 'Enter'];

/** Props that call `onLongPress` when an element is pressed and held, by finger or with Space or Enter. */
export function useLongPress(onLongPress) {
  const timer = useRef(null);
  const cancel = () => clearTimeout(timer.current);
  const press = () => {
    cancel();
    timer.current = setTimeout(onLongPress, LONG_PRESS_MS);
  };
  return {
    onPointerDown: press,
    onKeyDown: (event) => {
      if (!PRESS_KEYS.includes(event.key)) return;
      event.preventDefault();
      if (!event.repeat) press();
    },
    onKeyUp: cancel,
    onBlur: cancel,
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
