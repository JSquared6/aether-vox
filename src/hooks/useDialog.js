import { useEffect, useState } from 'react';

/** Moves focus back to the open drawer after the thing that had it was removed. */
export const focusOpenDialog = () =>
  /** @type {HTMLElement | null} */ (document.querySelector('.sheet'))?.focus({ preventScroll: true });

/**
 * Keyboard and screen-reader manners for anything that opens over the unit: focus moves into `ref` when it
 * opens and returns when it closes. Escape runs `onEscape`, when given.
 *
 * @param {React.RefObject<HTMLElement | null>} ref the dialog
 * @param {() => void} [onEscape]
 */
export function useDialog(ref, onEscape) {
  const [openedFrom] = useState(() => /** @type {HTMLElement | null} */ (document.activeElement));
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    return () => openedFrom?.focus?.({ preventScroll: true });
  }, [ref, openedFrom]);
  useEffect(() => {
    /** @param {KeyboardEvent} event */
    const onKey = (event) => {
      if (event.key === 'Escape') onEscape?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEscape]);
}
