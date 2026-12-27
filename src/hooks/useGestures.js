import { useRef } from 'react';

const LONG_PRESS_MS = 700;
const DOUBLE_TAP_MS = 380;
const PRESS_KEYS = [' ', 'Enter'];

/**
 * For things that react to being pressed and held, by finger or with Space or Enter.
 *
 * @param {() => void} onLongPress
 * @returns {React.HTMLAttributes<HTMLElement>} props for the element
 */
export function useLongPress(onLongPress) {
  /** @type {React.RefObject<ReturnType<typeof setTimeout> | undefined>} */
  const timer = useRef(undefined);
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

/**
 * For things that react to two quick taps.
 *
 * @param {() => void} onDoubleTap
 * @returns {() => void} a click handler
 */
export function useDoubleTap(onDoubleTap) {
  const lastTap = useRef(0);
  return () => {
    const now = Date.now();
    const isDouble = now - lastTap.current < DOUBLE_TAP_MS;
    lastTap.current = isDouble ? 0 : now;
    if (isDouble) onDoubleTap();
  };
}
