/**
 * The words of the first-run walkthrough.
 *
 * @module
 */
import { GUIDE } from './guide.js';

/**
 * @typedef {object} TourStep
 * One card of a walkthrough.
 * @property {string} title
 * @property {string} text
 * @property {string} [sel] a CSS selector for the control to highlight; without it the card sits in the middle
 * @property {boolean} [setup] adds the name box and the flashing-lights switch
 * @property {boolean} [tryPower] adds a button that switches the unit on
 * @property {boolean} [offerHunt] adds a button that starts The Hunt
 */

/**
 * A step that highlights a control, with the words help mode uses for it.
 *
 * @param {string} key a key of GUIDE
 * @returns {TourStep}
 */
const pointAt = (key) => ({ sel: `[data-help="${key}"]`, ...GUIDE[key] });

/**
 * The first-run walkthrough.
 *
 * @type {TourStep[]}
 */
export const TOUR_STEPS = [
  {
    title: 'Welcome, investigator',
    text: 'What should the unit call you? Some effects flash and shake. That is up to you too.',
    setup: true,
  },
  {
    ...pointAt('power'),
    text: 'Wakes the unit. If your phone asks about motion, say yes.',
    tryPower: true,
  },
  {
    ...pointAt('meter'),
    text: 'The needle jumps when you move the phone. Tap ZERO CAL, the brass knob, to settle it so that a spike stands out.',
  },
  pointAt('spirit'),
  {
    ...pointAt('record'),
    text: 'Records 5 seconds while the reels turn, and saves it as a tape. Then press ▶. The keys beside it play slow, backwards or in a big echoing hall.',
  },
  {
    sel: '[data-tour="dock"]',
    title: 'Everything else',
    offerHunt: true,
    text: 'HUNT is a ghost hunt round your home. CASES is for writing up what you found. TAPES keeps your recordings. MENU has help, sharing and settings.',
  },
];
