/**
 * The first-run walkthrough. Each step: { title, text, sel?, setup? }.
 * `setup` adds the name box and the flashing-lights switch.
 * `sel` is a CSS selector for the control to highlight; without it the card sits in the middle.
 */
import { GUIDE, SECRET_HINT } from './guide.js';

const pointAt = (key) => ({ sel: `[data-help="${key}"]`, ...GUIDE[key] });

export const TOUR_STEPS = [
  {
    title: 'Welcome, investigator',
    text: 'What should the unit call you? Some effects flash: if flashing lights bother you, turn them off here.',
    setup: true,
  },
  pointAt('power'),
  pointAt('meter'),
  pointAt('zero'),
  pointAt('spirit'),
  pointAt('record'),
  pointAt('tapes'),
  pointAt('cases'),
  pointAt('menu'),
  { title: 'You are ready', text: SECRET_HINT },
];
