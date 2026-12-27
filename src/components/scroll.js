/**
 * Scrolls to the top, if the element is there.
 *
 * @param {string} selector
 */
const toTop = (selector) => document.querySelector(selector)?.scrollTo(0, 0);

/** Scrolls the open drawer to its top. Its class name is in ui/Sheet.jsx. */
export const scrollSheetToTop = () => toTop('.sheet-scroll'); // see ui/Sheet.jsx
/** Scrolls the unit to its top. Its class name is in instrument/Unit.jsx. */
export const scrollUnitToTop = () => toTop('.unit-scroll'); // see instrument/Unit.jsx
