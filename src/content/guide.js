/**
 * What every control does, in plain words. Used three ways:
 *  - Help mode: tapping an element with data-help="<key>" shows that entry.
 *  - The field guide under Menu > Help lists them all, in this order.
 *  - The walkthrough (tour.js) points at the same data-help elements.
 *
 * @module
 */

/**
 * The entries, by their data-help key.
 *
 * @type {Record<string, { title: string, text: string }>}
 */
export const GUIDE = {
  power: {
    title: 'Power',
    text: 'Wakes the unit: the meter lights up, the sensors start and the Geiger clicks begin. Some phones ask to use motion sensors: say yes.',
  },
  meter: {
    title: 'EMF meter',
    text: 'Shows field strength in milligauss (mG). The needle jumps when you move the phone. PEAK is the highest reading so far. The small tag shows what drives it: SIM = simulated, MOTION = phone movement, MAG = real magnetic sensor. The COLD SPOT temperature is always make-believe.',
  },
  zero: {
    title: 'Zero calibrate',
    text: 'Tap the brass knob to tell the unit "this is normal". The needle settles near zero, so a spike stands out. It also clears PEAK.',
  },
  spirit: {
    title: 'Spirit Box',
    text: 'Sweeps radio static and now and then speaks an old-fashioned word. Needs POWER on. Best in a quiet room.',
  },
  sound: {
    title: 'Sound',
    text: 'Mutes or unmutes everything the unit makes. On an iPhone, check the silent switch on the side too.',
  },
  record: {
    title: 'Record',
    text: 'Records 5 seconds from the microphone while the reels turn. Tap again to stop early. Every recording is saved as a tape.',
  },
  play: {
    title: 'Play',
    text: 'Plays the chosen tape in the chosen way: 1× normal, 0.75× slow and deep, REV backwards, HALL with a big echo.',
  },
  waterfall: {
    title: 'Sound picture',
    text: 'Draws sound as it happens: time scrolls left, pitch goes up, brighter means louder. Faint voices show up as glowing bands.',
  },
  hunt: {
    title: 'The Hunt',
    text: 'A ghost hunt round your own home. Solve riddles, find the places, and choose what to do when something finds you. Every choice changes the story.',
  },
  tapes: {
    title: 'Tapes',
    text: 'All your recordings. Name them, sort them (voice, whisper, knock…), grade them A, B or C, and look at their sound picture.',
  },
  cases: {
    title: 'Case files',
    text: 'Write up an investigation: time, peak reading, spirit name and notes. Saved on this phone, no internet needed.',
  },
  menu: {
    title: 'Menu',
    text: 'Help, your name, sharing with friends, settings, backups and starting over.',
  },
};

/** A nudge towards the two hidden features, at the end of the field guide. */
export const SECRET_HINT =
  'The brass has secrets it does not label. Try pressing and holding things. Try tapping them twice.';
