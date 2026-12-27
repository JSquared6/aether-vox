import { useCallback, useEffect, useState } from 'react';

/**
 * Which full-screen layer is open ('menu', 'cases', 'help', ...), or null for the unit itself.
 * Every layer the user opens is one step in the browser's history, so the phone's Back button returns to
 * whatever was there before: Menu > Walk-through > Back shows the Menu again.
 */
export function useLayer() {
  const [layer, setLayer] = useState(null);

  useEffect(() => {
    // A refresh always starts at the unit, whatever was open before.
    history.replaceState(null, '', location.pathname + location.search);
    const onBack = () => setLayer(history.state?.layer ?? null);
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  const open = useCallback((name) => {
    const depth = (history.state?.depth ?? 0) + 1;
    history.pushState({ layer: name, depth }, '', `#${name}`);
    setLayer(name);
  }, []);

  /** Shows a layer at launch, without a history step. */
  const start = setLayer;

  /** One step back, like the Back button. */
  const close = useCallback(() => {
    if (history.state?.layer) history.back();
    else setLayer(null);
  }, []);

  /** Straight back to the unit, however many layers are open. */
  const closeAll = useCallback(() => {
    if (history.state?.depth) history.go(-history.state.depth);
    else setLayer(null);
  }, []);

  return { layer, open, start, close, closeAll };
}
