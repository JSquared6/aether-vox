/**
 * @typedef {object} PlaybackMode
 * One way to play a tape.
 * @property {'norm' | 'slow' | 'rev' | 'hall'} id
 * @property {string} label on the button
 * @property {string} help for screen readers: "Mode REV: plays the tape backwards"
 */

/**
 * Tape playback modes, in button order. `id` is what audio/evp.js understands.
 *
 * @type {PlaybackMode[]}
 */
export const PLAYBACK_MODES = [
  { id: 'norm', label: '1×', help: 'plays the tape at normal speed' },
  { id: 'slow', label: '0.75×', help: 'plays the tape slower and deeper' },
  { id: 'rev', label: 'REV', help: 'plays the tape backwards' },
  { id: 'hall', label: 'HALL', help: 'plays the tape with a big hall echo' },
];
