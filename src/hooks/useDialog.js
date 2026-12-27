import { useEffect, useState } from 'react';

/**
 * Keyboard and screen-reader manners for anything that opens over the unit: focus moves into `ref` when it
 * opens and returns when it closes. Escape runs `onEscape`, when given.
 */
export function useDialog(ref, onEscape) {
  const [openedFrom] = useState(() => document.activeElement);
  useEffect(() => {
    ref.current.focus({ preventScroll: true });
    return () => openedFrom?.focus?.({ preventScroll: true });
  }, [ref, openedFrom]);
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onEscape?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEscape]);
}
