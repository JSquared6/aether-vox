/**
 * The rules of The Hunt: a choose-your-own-adventure round the house. No screen, sound or storage in here.
 *
 *   fork ─> riddle ─> encounter ─> choose ─> aftermath ─┐   six times
 *    ^                (task, not always)                │
 *    └──────────────────────────────────────────────────┘
 *   then: name ─> finale ─> ending
 *
 * A hunt is a plain object that can be saved as it is. play() never changes it, but returns the next one.
 *
 * @module
 */
/** @import { SavedHunt } from '../data/schema.js' */
/** @import { Choice, Encounter } from '../content/hunt/encounters.js' */
/** @import { Finale } from '../content/hunt/endings.js' */
/** @import { Ghost } from '../content/hunt/ghosts.js' */
/** @import { Place } from '../content/hunt/places.js' */
import { ENCOUNTERS, ITEMS } from '../content/hunt/encounters.js';
import { ENDINGS, FINALES, MOODS, RANKS } from '../content/hunt/endings.js';
import { GHOSTS } from '../content/hunt/ghosts.js';
import { PLACES } from '../content/hunt/places.js';
import { isAnswer, isSameText } from './answers.js';

/**
 * @typedef {() => number} Random
 * Returns a number from 0 up to 1, like Math.random. Tests pass one that is not random.
 */
/**
 * @typedef {{ kind: 'hold' } | { kind: 'hear', said: string, others: string[] } | { kind: 'backwards', text: string
 *   }} HuntTask
 * A task as one hunt uses it: with a single word to hear or text to read.
 */

/** One clue per letter of the ghost's name. */
export const CLUES = 6;
/** Wrong answers before the hint shows by itself. */
export const HINT_AFTER = 2;
/** Wrong answers before the player may give up a letter. */
export const GIVE_UP_AFTER = 4;
/** Wrong names before the letters slide into their places. */
export const NAME_HELP_AFTER = 2;
const TRAILS = 2; // to choose from at a fork
const CLUES_PER_ACT = 2;
/** Trust the ghost needs before it believes the player. */
const TRUST_NEEDED = { free: 2, befriend: 4 };

/**
 * Finds an entry by its id. Hunts are checked by resume() first, so in a running hunt it is always there.
 *
 * @template {{ id: string }} E
 * @param {E[]} list
 * @param {string} id
 * @returns {E}
 */
const byId = (list, id) => /** @type {E} */ (list.find((entry) => entry.id === id));
/**
 * The ghost of a hunt.
 *
 * @param {SavedHunt} hunt
 * @returns {Ghost}
 */
export const ghostOf = (hunt) => byId(GHOSTS, hunt.ghost);
/**
 * The place the player is looking for.
 *
 * @param {SavedHunt} hunt
 * @returns {Place}
 */
export const placeOf = (hunt) => byId(PLACES, hunt.place);
/**
 * What the player meets at this clue.
 *
 * @param {SavedHunt} hunt
 * @returns {Encounter}
 */
export const encounterOf = (hunt) => byId(ENCOUNTERS, hunt.encounter);

/**
 * The encounter's task with the word or text that this hunt uses.
 *
 * @param {SavedHunt} hunt
 * @returns {HuntTask | undefined} undefined when it has none
 */
export function testOf(hunt) {
  const { test } = encounterOf(hunt);
  const [deal] = hunt.order; // chosen by chance when the hunt began, and saved with it
  if (test?.kind === 'hear') return { kind: test.kind, ...test.words[deal % test.words.length] };
  if (test?.kind === 'backwards') return { kind: test.kind, text: test.texts[deal % test.texts.length] };
  return test;
}
/**
 * One entry of a list, by chance.
 *
 * @template E
 * @param {E[]} list
 * @param {Random} random
 * @returns {E}
 */
const pick = (list, random) => list[Math.floor(random() * list.length)];

/**
 * The same entries in a random order.
 *
 * @template E
 * @param {E[]} list
 * @param {Random} random
 * @returns {E[]}
 */
function shuffled(list, random) {
  const left = [...list];
  return list.map(() => left.splice(Math.floor(random() * left.length), 1)[0]);
}

/**
 * The places this hunt has not sent the player to yet.
 *
 * @param {SavedHunt} hunt
 * @returns {Place[]}
 */
const unseenPlaces = (hunt) => PLACES.filter(({ id }) => !hunt.visited.includes(id));

/**
 * Offers two trails in different parts of the house.
 *
 * @param {SavedHunt} hunt
 * @param {Random} random
 * @returns {SavedHunt}
 */
function toFork(hunt, random) {
  /** @type {Place[]} */
  const trails = [];
  for (const place of shuffled(unseenPlaces(hunt), random)) {
    if (trails.length < TRAILS && !trails.some(({ zone }) => zone === place.zone)) trails.push(place);
  }
  return { ...hunt, phase: 'fork', trails: trails.map(({ id }) => id), place: '', misses: 0 };
}

/**
 * Asks the riddle of a place.
 *
 * @param {SavedHunt} hunt
 * @param {string} place its id
 * @returns {SavedHunt}
 */
const toRiddle = (hunt, place) => ({
  ...hunt,
  phase: 'riddle',
  place,
  misses: 0,
  visited: [...hunt.visited, place],
});

/**
 * Lets the player run into something that fits how far the hunt is.
 *
 * @param {SavedHunt} hunt
 * @param {Random} random
 * @returns {SavedHunt}
 */
function toEncounter(hunt, random) {
  const act = Math.floor(hunt.clue / CLUES_PER_ACT) + 1;
  const left = ENCOUNTERS.filter(({ id, act: when }) => when === act && !hunt.met.includes(id));
  const fresh = left.filter(({ id }) => !hunt.metLastTime.includes(id));
  const encounter = pick(fresh.length > 0 ? fresh : left, random);
  return {
    ...hunt,
    phase: encounter.test ? 'encounter' : 'choose',
    encounter: encounter.id,
    met: [...hunt.met, encounter.id],
    passed: null,
  };
}

/**
 * A new hunt.
 *
 * @param {Random} [random]
 * @param {SavedHunt | null} [last] the hunt before: its ghost does not come again, and its encounters only when
 *   nothing else is left
 * @returns {SavedHunt}
 */
export function begin(random = Math.random, last = null) {
  const blank = {
    phase: '', // set by toFork(), like the next three
    trails: [],
    place: '',
    misses: 0,
    ghost: pick(
      GHOSTS.filter(({ id }) => id !== last?.ghost),
      random,
    ).id,
    order: shuffled([...Array(CLUES).keys()], random), // which letter of the name each clue is worth
    clue: 0, // clues finished so far
    won: [], // clue numbers whose letter was won
    trust: 0,
    items: [],
    visited: [],
    met: [],
    metLastTime: last?.met ?? [],
    encounter: '',
    passed: null, // how the encounter's task went; null when it had none
    choice: 0,
    nameMisses: 0,
    named: false,
    ending: '',
  };
  return toFork(blank, random);
}

/**
 * Why a finale leads where it does.
 *
 * @param {string} finale the id of a finale
 * @param {SavedHunt} hunt
 * @returns {string} a key of ENDINGS
 */
function endingFor(finale, { named, trust }) {
  const believed = (/** @type {number} */ needed) => (named && trust >= needed ? null : 'lingers');
  /** @type {Record<string, string>} */
  const endings = {
    banish: named ? 'banished' : 'followed',
    free: believed(TRUST_NEEDED.free) ?? 'freed',
    befriend: believed(TRUST_NEEDED.befriend) ?? 'befriended',
    trap: 'trapped',
    remember: 'remembered',
    run: 'escaped',
  };
  return endings[finale];
}

/**
 * Whether the player has what a choice needs.
 *
 * @param {SavedHunt} hunt
 * @param {{ needs?: string }} choice
 * @returns {boolean}
 */
const allowed = (hunt, { needs }) => !needs || hunt.items.includes(needs);
/**
 * The choices this player has now.
 *
 * @param {SavedHunt} hunt
 * @returns {Choice[]}
 */
export const openChoices = (hunt) => encounterOf(hunt).choices.filter((choice) => allowed(hunt, choice));
/**
 * The ways this player can end the hunt.
 *
 * @param {SavedHunt} hunt
 * @returns {Finale[]}
 */
export const openFinales = (hunt) => FINALES.filter((finale) => allowed(hunt, finale));
/**
 * Whether enough places are left to swap this riddle for another.
 *
 * @param {SavedHunt} hunt
 * @returns {boolean}
 */
export const canSwap = (hunt) => unseenPlaces(hunt).length > CLUES - hunt.clue + TRAILS;

/**
 * What each action does, and the phase it belongs to. An action in any other phase is ignored, as in a double tap.
 *
 * @type {Record<string, { phase: string, run: (hunt: SavedHunt, value: any, random: Random) => SavedHunt }>}
 */
const ACTIONS = {
  /** value: the id of the trail to follow */
  follow: { phase: 'fork', run: (hunt, id) => (hunt.trails.includes(id) ? toRiddle(hunt, id) : hunt) },
  /** value: what the player typed */
  guess: {
    phase: 'riddle',
    run: (hunt, text, random) =>
      isAnswer(text, placeOf(hunt).answers)
        ? toEncounter({ ...hunt, won: [...hunt.won, hunt.clue] }, random)
        : { ...hunt, misses: hunt.misses + 1 },
  },
  /** The hint, for those who ask before guessing wrong often enough. */
  hint: { phase: 'riddle', run: (hunt) => ({ ...hunt, misses: Math.max(hunt.misses, HINT_AFTER) }) },
  /** Another riddle, for homes that lack this place. */
  swap: {
    phase: 'riddle',
    run: (hunt, _, random) => (canSwap(hunt) ? toRiddle(hunt, pick(unseenPlaces(hunt), random).id) : hunt),
  },
  /** Moves on without the letter. */
  giveUp: {
    phase: 'riddle',
    run: (hunt, _, random) => (hunt.misses >= GIVE_UP_AFTER ? toEncounter(hunt, random) : hunt),
  },
  /** value: true when the encounter's task was passed */
  test: {
    phase: 'encounter',
    run: (hunt, passed) => ({ ...hunt, phase: 'choose', passed, trust: hunt.trust + (passed ? 1 : -1) }),
  },
  /** value: the chosen entry of openChoices() */
  choose: {
    phase: 'choose',
    run: (hunt, choice) => ({
      ...hunt,
      phase: 'aftermath',
      choice: encounterOf(hunt).choices.indexOf(choice),
      trust: hunt.trust + choice.trust,
      items: choice.gives ? [...new Set([...hunt.items, choice.gives])] : hunt.items,
    }),
  },
  onward: {
    phase: 'aftermath',
    run: (hunt, _, random) => {
      const next = { ...hunt, clue: hunt.clue + 1 };
      return next.clue < CLUES ? toFork(next, random) : { ...next, phase: 'name' };
    },
  },
  /** value: the name the player typed */
  name: {
    phase: 'name',
    run: (hunt, text) =>
      isSameText(text, ghostOf(hunt).name)
        ? { ...hunt, phase: 'finale', named: true }
        : { ...hunt, nameMisses: hunt.nameMisses + 1 },
  },
  nameless: { phase: 'name', run: (hunt) => ({ ...hunt, phase: 'finale' }) },
  /** value: the id of the chosen finale */
  finish: { phase: 'finale', run: (hunt, id) => ({ ...hunt, phase: 'ending', ending: endingFor(id, hunt) }) },
};

/**
 * Plays one step.
 *
 * @param {SavedHunt} hunt
 * @param {string} action a key of ACTIONS
 * @param {any} [value] what the action needs, see ACTIONS
 * @param {Random} [random]
 * @returns {SavedHunt} the hunt after it, or the same object when the action does not fit the moment
 */
export function play(hunt, action, value, random = Math.random) {
  const { phase, run } = ACTIONS[action];
  return hunt.phase === phase ? run(hunt, value, random) : hunt;
}

const AFTER_ANSWER = ['encounter', 'choose', 'aftermath'];

/**
 * The letters won so far, in the order the clues gave them. null marks one that was lost.
 *
 * @param {SavedHunt} hunt
 * @returns {(string | null)[]}
 */
export function letters(hunt) {
  const { name } = ghostOf(hunt);
  const answered = hunt.clue + (AFTER_ANSWER.includes(hunt.phase) ? 1 : 0);
  return hunt.order.slice(0, answered).map((at, clue) => (hunt.won.includes(clue) ? name[at] : null));
}

/**
 * The same letters, but each in its place in the name. null marks a gap.
 *
 * @param {SavedHunt} hunt
 * @returns {(string | null)[]}
 */
export function lettersInPlace(hunt) {
  return [...ghostOf(hunt).name].map((letter, at) =>
    hunt.won.includes(hunt.order.indexOf(at)) ? letter : null,
  );
}

/**
 * The title the player earned.
 *
 * @param {SavedHunt} hunt
 * @returns {string}
 */
export const rank = (hunt) =>
  (
    RANKS.find(({ letters: needed, named }) => hunt.won.length >= needed && (hunt.named || !named)) ??
    RANKS[RANKS.length - 1]
  ).title;

/**
 * "3/6": the clue a hunt is at, or null when there is none to go on with.
 *
 * @param {SavedHunt | null} hunt
 * @returns {string | null}
 */
export function progressText(hunt) {
  if (!hunt || hunt.phase === 'ending') return null;
  return `${Math.min(hunt.clue + 1, CLUES)}/${CLUES}`;
}

/**
 * How the ghost feels about the player, in words. The limits are those that decide the ending.
 *
 * @param {SavedHunt} hunt
 * @returns {string}
 */
export function mood({ trust }) {
  if (trust >= TRUST_NEEDED.befriend) return MOODS.befriend;
  if (trust >= TRUST_NEEDED.free) return MOODS.free;
  return trust >= 0 ? MOODS.wary : MOODS.angry;
}

/**
 * The endings found so far, per ghost.
 *
 * @param {string[]} keys made by endingKey()
 * @returns {{ ghost: Ghost, titles: string[] }[]}
 */
export const collection = (keys) =>
  GHOSTS.map((ghost) => ({
    ghost,
    titles: Object.keys(ENDINGS)
      .filter((ending) => keys.includes(`${ghost.id}:${ending}`))
      .map((ending) => ENDINGS[ending].title),
  }));

/**
 * An ending's text with the ghost's name in it, or "it" ("It" where a sentence starts) when it was never named.
 *
 * @param {SavedHunt} hunt
 * @returns {string}
 */
export function endingText(hunt) {
  const { text } = ENDINGS[hunt.ending];
  if (hunt.named) return text.replace('{name}', ghostOf(hunt).name);
  return text.replace(/(^|[.!?] )\{name\}/, '$1It').replace('{name}', 'it');
}

/**
 * "hollis:freed": what goes into the collection of endings.
 *
 * @param {SavedHunt} hunt
 * @returns {string}
 */
export const endingKey = (hunt) => `${hunt.ghost}:${hunt.ending}`;
/** Every ghost with every ending. */
export const ENDINGS_TO_FIND = GHOSTS.length * Object.keys(ENDINGS).length;

/**
 * Whether a hunt saved during an encounter still fits that encounter.
 *
 * @param {SavedHunt} saved
 * @returns {boolean}
 */
const inEncounterMakesSense = (saved) => {
  const encounter = encounterOf(saved);
  if (!encounter) return false;
  if (saved.phase === 'encounter') return Boolean(encounter.test);
  return saved.phase !== 'aftermath' || Boolean(encounter.choices[saved.choice]);
};

/**
 * Whether a place still exists.
 *
 * @param {string} id
 * @returns {boolean}
 */
const isKnownPlace = (id) => Boolean(byId(PLACES, id));
/**
 * Whether a hunt saved between its first and last clue has a place.
 *
 * @param {SavedHunt} hunt
 * @returns {boolean}
 */
const midHunt = ({ clue, place }) => clue < CLUES && isKnownPlace(place);
/**
 * For each phase: does the saved hunt hold what that phase needs?
 *
 * @type {Record<string, (hunt: SavedHunt) => boolean>}
 */
const MAKES_SENSE = {
  fork: ({ clue, trails }) => clue < CLUES && trails.length === TRAILS && trails.every(isKnownPlace),
  riddle: midHunt,
  encounter: (saved) => midHunt(saved) && inEncounterMakesSense(saved),
  choose: (saved) => midHunt(saved) && inEncounterMakesSense(saved),
  aftermath: (saved) => midHunt(saved) && inEncounterMakesSense(saved),
  name: () => true,
  finale: () => true,
  ending: ({ ending }) => ending in ENDINGS,
};
/**
 * Whether the order holds every letter of the name exactly once.
 *
 * @param {number[]} order
 * @returns {boolean}
 */
const isWholeName = (order) => [...order].sort().join() === [...Array(CLUES).keys()].join();

/**
 * Checks that a saved hunt still makes sense. An update may have removed the ghost or place it was about, and
 * a restored backup may hold anything.
 *
 * @param {SavedHunt | null} saved
 * @returns {SavedHunt | null} null when it cannot be played on
 */
export function resume(saved) {
  if (!saved || !Object.keys(MAKES_SENSE).includes(saved.phase) || !ghostOf(saved)) return null;
  const isSound = isWholeName(saved.order) && saved.items.every((item) => item in ITEMS);
  return isSound && MAKES_SENSE[saved.phase](saved) ? saved : null;
}
