import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * @typedef {object} LayerEntry
 * One entry in the browser's history.
 * @property {string | null} layer null for the unit itself
 * @property {number} step which page of the layer, from 0
 * @property {number} [depth] how many entries it is above the unit
 */
/**
 * @typedef {object} Nav
 * What is open, and the ways to move about.
 * @property {string | null} layer the open layer, or null for the unit
 * @property {number} step its page, from 0
 * @property {(layer: string) => void} open opens a layer on top of what is there
 * @property {() => void} nextStep goes on to the open layer's next page
 * @property {(layer: string) => void} start shows a layer at launch in place of the unit
 * @property {() => void} back goes one entry back, like the Back button
 * @property {() => void} close leaves this layer, whatever page it is on
 * @property {(next?: string | null) => void} closeAll goes straight to the unit, and then on to `next`, if given
 */

/**
 * No layer: the unit itself.
 *
 * @type {LayerEntry}
 */
const UNIT = { layer: null, step: 0 };

/**
 * Which full-screen layer is open ('menu', 'cases', 'help', ...), or null for the unit itself.
 * Every layer the user opens is one entry in the browser's history, so the phone's Back button returns to
 * whatever was there before: Menu > Walk-through > Back shows the Menu again. Layers with several pages, like the
 * walkthrough, get an entry per page: `step` counts them from 0.
 * Each entry holds { layer, step, depth }, where depth is its distance from the unit.
 *
 * @returns {Nav}
 */
export function useLayer() {
  const [current, setCurrent] = useState(UNIT);
  /** @type {React.RefObject<{ next: string | null } | null>} */
  const goingTo = useRef(null); // while closeAll() is under way: { next }

  /** Opens a page as a new entry in the browser's history. */
  const push = useCallback((/** @type {string} */ layer, /** @type {number} */ step) => {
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

  /** Opens a layer on top of what is there. */
  const open = useCallback((/** @type {string} */ layer) => push(layer, 0), [push]);

  /** On to the next page of the open layer. */
  const nextStep = () => {
    if (current.layer) push(current.layer, current.step + 1);
  };

  /** Shows a layer at launch in place of the unit: Back leaves the site as usual, and later pages return to it. */
  const start = useCallback((/** @type {string} */ layer) => {
    const entry = { layer, step: 0, depth: 0 };
    history.replaceState(entry, '');
    setCurrent(entry);
  }, []);

  /** Back to the unit without going through the history, for a layer shown at launch. */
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
    (/** @type {string | null} */ next = null) => {
      if (history.state?.depth) {
        goingTo.current = { next };
        history.go(-history.state.depth);
      } else showUnit();
    },
    [showUnit],
  );

  return { layer: current.layer, step: current.step, open, nextStep, start, back, close, closeAll };
}
