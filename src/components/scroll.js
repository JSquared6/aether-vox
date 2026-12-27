/** Scrolls the open drawer, or the unit, back to its top. The only code that knows the class names of what scrolls. */
const toTop = (selector) => document.querySelector(selector)?.scrollTo(0, 0);

export const scrollSheetToTop = () => toTop('.sheet-scroll'); // see ui/Sheet.jsx
export const scrollUnitToTop = () => toTop('.unit-scroll'); // see instrument/Unit.jsx
