/**
 * How a hunt can end.
 *
 * @module
 */

/**
 * @typedef {{ id: string, text: string, needs?: string }} Finale `needs` is a key of ITEMS
 * Something the player can do at the end. Which ending follows is in hunt/engine.js.
 */
/**
 * @typedef {{ title: string, mood: 'peace' | 'wrath', text: string }} Ending `mood` picks the ghost's last words
 * How the story ends. {name} in the text becomes the ghost's name, or "It" when the player never found it out.
 */
/**
 * What the player can do at the end.
 *
 * @type {Finale[]}
 */
export const FINALES = [
  { id: 'banish', text: 'Order it to leave this house' },
  { id: 'free', text: 'Tell it that it can rest now' },
  { id: 'befriend', text: 'Ask it to stay, as a friend' },
  { id: 'trap', text: 'Ring the bell and trap it inside', needs: 'bell' },
  { id: 'remember', text: 'Give it back its photograph', needs: 'photo' },
  { id: 'run', text: 'Run' },
];

/**
 * Every ending, by its id.
 *
 * @type {Record<string, Ending>}
 */
export const ENDINGS = {
  banished: {
    title: 'Banished',
    mood: 'wrath',
    text: 'You say the name out loud. {name} is torn away like smoke in a wind, and the house is only a house again.',
  },
  freed: {
    title: 'Set free',
    mood: 'peace',
    text: '{name} looks at you, then at something bright that you cannot see. The cold goes with it, and it does not come back.',
  },
  befriended: {
    title: 'A friend in the walls',
    mood: 'peace',
    text: '{name} stays. Some nights a light is on when you left it off, and your lost things turn up on the table.',
  },
  trapped: {
    title: 'In the bell',
    mood: 'wrath',
    text: 'The bell rings once and {name} is inside. Keep it somewhere safe. Never, ever let it ring.',
  },
  remembered: {
    title: 'Remembered',
    mood: 'peace',
    text: 'The scratches on the photograph heal. {name} smiles out of it, and the room is suddenly warm.',
  },
  lingers: {
    title: 'It does not trust you',
    mood: 'wrath',
    text: 'It wants to believe you, but it does not. {name} sinks into the walls to wait for somebody kinder.',
  },
  followed: {
    title: 'It followed you',
    mood: 'wrath',
    text: 'You gave an order without a name. {name} only laughs. When you leave the room, two sets of footsteps go.',
  },
  escaped: {
    title: 'You got away',
    mood: 'wrath',
    text: 'You run and do not look back. Behind you {name} shuts the door, gently. It has had visitors before.',
  },
};

/** What the player notices before the final choice: how far the ghost trusts them. See mood() in hunt/engine.js. */
export const MOODS = {
  befriend: 'It has come to trust you. It would like to stay.',
  free: 'It is listening. It wants to believe you.',
  wary: 'It is watching you warily. You have not won its trust.',
  angry: 'It is angry. You were not kind to it.',
};

/**
 * Ranks by how many letters were won, from most to fewest. The first also takes saying the name.
 *
 * @type {{ letters: number, named?: boolean, title: string }[]}
 */
export const RANKS = [
  { letters: 6, named: true, title: 'Master Medium' },
  { letters: 4, title: 'Ghost Finder' },
  { letters: 2, title: 'Night Watcher' },
  { letters: 0, title: 'Brave Beginner' },
];
