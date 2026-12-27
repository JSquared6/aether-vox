/**
 * Who can haunt The Hunt.
 *
 * @module
 */

/**
 * @typedef {object} Ghost
 * A ghost that can haunt a hunt.
 * @property {string} id
 * @property {string} name six capital letters
 * @property {string} about the clue shown while the player works out the name
 * @property {string} peace its last words when things end kindly
 * @property {string} wrath its last words when they do not
 */

/**
 * The ghosts of The Hunt. Every name has exactly six letters, one per clue.
 *
 * @type {Ghost[]}
 */
export const GHOSTS = [
  {
    id: 'hollis',
    name: 'HOLLIS',
    about: 'A lamplighter who never finished his last round.',
    peace: 'Every lamp is lit. I can go home now.',
    wrath: 'I will put out every light you own.',
  },
  {
    id: 'agatha',
    name: 'AGATHA',
    about: 'A schoolteacher, still counting children who left a hundred years ago.',
    peace: 'All present. Class dismissed.',
    wrath: 'You will stay behind after the bell. For ever.',
  },
  {
    id: 'edmund',
    name: 'EDMUND',
    about: 'A clockmaker who tried to stop midnight, and did.',
    peace: 'Listen. It is ticking again.',
    wrath: 'Your time is mine now.',
  },
  {
    id: 'winnie',
    name: 'WINNIE',
    about: 'The best hide-and-seek player of 1874. She is still waiting to be found.',
    peace: 'You found me! Now it is your turn to hide.',
    wrath: 'Ready or not, here I come.',
  },
  {
    id: 'jasper',
    name: 'JASPER',
    about: 'A stage magician whose vanishing act worked once too often.',
    peace: 'And for my final trick, goodbye.',
    wrath: 'Pick a card. It has your name on it.',
  },
  {
    id: 'hester',
    name: 'HESTER',
    about: 'A baker who hears someone in her kitchen every night. It is you.',
    peace: 'Sit. Eat. You were only ever hungry, like me.',
    wrath: 'Who has been touching my things?',
  },
  {
    id: 'violet',
    name: 'VIOLET',
    about: 'A singer who is still waiting for the applause.',
    peace: 'Thank you. You have been a lovely audience.',
    wrath: 'You will hum my song and never know why.',
  },
  {
    id: 'barney',
    name: 'BARNEY',
    about: 'A night watchman who does not know that his shift is over.',
    peace: 'All quiet. Signing off.',
    wrath: 'Halt! Nobody leaves on my watch.',
  },
];
