import { useCallback, useEffect, useRef, useState } from 'react';

const UNIT = { layer: null, step: 0 };

/**
 * Which full-screen layer is open ('menu', 'cases', 'help', ...), or null for the unit itself.
 * Every layer the user opens is one entry in the browser's history, so the phone's Back button returns to
 * whatever was there before: Menu > Walk-through > Back shows the Menu again. Layers with several pages, like the
 * walkthrough, get an entry per page: `step` counts them from 0.
 * Each entry holds { layer, step, depth }, where depth is its distance from the unit.
 */
export function useLayer() {
  const [current, setCurrent] = useState(UNIT);
  const goingTo = useRef(null); // while closeAll() is under way: { next }

  const push = useCallback((layer, step) => {
    const entry = { layer, step, depth: (history.state?.depth ?? 0) + 1 };
    history.pushState(entry, '', `#${layer}`);
    setCurrent(entry);
  }, []);

  useEffect(() => {
    // A refresh always starts at the unit, whatever was open before.
    history.replaceState(null, '', location.pathname + location.search);
    const onBack = () => {
      const target = goingTo.current;
      goingTo.current = null;
      if (target) history.replaceState(null, ''); // also forgets a first page underneath
      if (target?.next) push(target.next, 0);
      else setCurrent(history.state?.layer ? history.state : UNIT);
    };
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, [push]);

  const open = useCallback((layer) => push(layer, 0), [push]);

  /** On to the next page of the open layer. */
  const nextStep = () => push(current.layer, current.step + 1);

  /** Shows a layer at launch in place of the unit: Back leaves the site as usual, and later pages return to it. */
  const start = useCallback((layer) => {
    const entry = { layer, step: 0, depth: 0 };
    history.replaceState(entry, '');
    setCurrent(entry);
  }, []);

  const showUnit = useCallback(() => {
    history.replaceState(null, '');
    setCurrent(UNIT);
  }, []);

  /** One entry back, like the Back button. */
  const back = useCallback(() => {
    if (history.state?.depth) history.back();
    else showUnit();
  }, [showUnit]);

  /** Out of this layer, whatever page it is on, to what was there before it. */
  const close = useCallback(() => {
    if (history.state?.depth) history.go(-(history.state.step + 1));
    else showUnit();
  }, [showUnit]);

  /** Straight back to the unit, however many layers are open, and then on to the layer `next`, if given. */
  const closeAll = useCallback(
    (next = null) => {
      if (history.state?.depth) {
        goingTo.current = { next };
        history.go(-history.state.depth);
      } else showUnit();
    },
    [showUnit],
  );

  return { layer: current.layer, step: current.step, open, nextStep, start, back, close, closeAll };
}
