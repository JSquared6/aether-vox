import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { ENCOUNTERS, ITEMS } from '../../src/content/hunt/encounters.js';
import { ENDINGS, FINALES, MOODS, RANKS } from '../../src/content/hunt/endings.js';
import { GHOSTS } from '../../src/content/hunt/ghosts.js';
import { PLACES, ZONES } from '../../src/content/hunt/places.js';
import { hydrateHunt } from '../../src/data/schema.js';
import { isAnswer } from '../../src/hunt/answers.js';
import * as engine from '../../src/hunt/engine.js';

/** A repeatable stand-in for Math.random. */
function seeded(seed) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

/** Everything a player could do next, assuming each riddle is solved. */
function moves(hunt) {
  switch (hunt.phase) {
    case 'fork':
      return hunt.trails.map((id) => ['follow', id]);
    case 'riddle':
      return [['guess', engine.placeOf(hunt).answers[0]]];
    case 'encounter':
      return [['test', true]];
    case 'choose':
      return engine.openChoices(hunt).map((choice) => ['choose', choice]);
    case 'aftermath':
      return [['onward']];
    case 'name':
      return [['name', engine.ghostOf(hunt).name], ['nameless']];
    case 'finale':
      return engine.openFinales(hunt).map(({ id }) => ['finish', id]);
    default:
      return [];
  }
}

describe('answers', () => {
  it.each([
    ['The FRIDGE!', 'fridge'],
    ['frige', 'fridge'],
    ['refridgerator', 'fridge'],
    ['my closet', 'closet'],
    ['under my bed', 'underbed'],
    ['the front dor', 'frontdoor'],
    ['microwave oven', 'microwave'],
    ['bookshelves', 'bookshelf'],
    ['tabel', 'table'],
    ['cupboard', 'closet'],
    ['shelves', 'bookshelf'],
  ])('accepts "%s"', (guess, id) => {
    expect(isAnswer(guess, PLACES.find((place) => place.id === id).answers)).toBe(true);
  });
  it.each([
    ['', 'bed'],
    ['   the ', 'bed'],
    ['red', 'bed'],
    ['bed', 'underbed'],
    ['fridge', 'stove'],
  ])('refuses "%s" for %s', (guess, id) => {
    expect(isAnswer(guess, PLACES.find((place) => place.id === id).answers)).toBe(false);
  });
  it('no answer also fits another place', () => {
    for (const place of PLACES)
      for (const other of PLACES.filter((p) => p !== place && p.id !== place.inside))
        for (const answer of place.answers)
          expect(isAnswer(answer, other.answers), `"${answer}" fits ${other.id}`).toBe(false);
  });
});

describe('the story', () => {
  it('is complete: names, zones, items and choices', () => {
    for (const { name } of GHOSTS) expect(name).toMatch(/^[A-Z]{6}$/);
    for (const { zone } of PLACES) expect(ZONES).toHaveProperty(zone);
    for (const act of [1, 2, 3])
      expect(ENCOUNTERS.filter((e) => e.act === act).length).toBeGreaterThanOrEqual(2);
    for (const { choices } of ENCOUNTERS) {
      expect(choices.filter(({ needs }) => !needs).length).toBeGreaterThanOrEqual(2);
      for (const { gives, needs } of choices)
        for (const item of [gives, needs].filter(Boolean)) expect(ITEMS).toHaveProperty(item);
    }
  });

  it('has no gaps: ids are unique and every text is there', () => {
    const texts = (entry, fields) => {
      for (const field of fields) expect(entry[field], `${entry.id ?? entry.text}: ${field}`).toMatch(/\S/);
    };
    for (const list of [GHOSTS, PLACES, ENCOUNTERS, FINALES])
      expect(new Set(list.map(({ id }) => id)).size).toBe(list.length);
    for (const ghost of GHOSTS) texts(ghost, ['id', 'about', 'peace', 'wrath']);
    for (const place of PLACES) {
      texts(place, ['id', 'riddle', 'hint', 'arrival']);
      expect(place.answers.length).toBeGreaterThan(0);
      if (place.almost) texts({ id: place.id, ...place.almost }, ['reply']);
    }
    for (const encounter of ENCOUNTERS) {
      texts(encounter, ['id', 'text']);
      expect([1, 2, 3], encounter.id).toContain(encounter.act);
      for (const choice of encounter.choices) {
        texts(choice, ['text', 'result']);
        expect(Number.isInteger(choice.trust), choice.text).toBe(true);
      }
    }
    for (const ending of Object.values(ENDINGS)) {
      texts(ending, ['title', 'text']);
      expect(['peace', 'wrath']).toContain(ending.mood);
    }
  });

  it('gives every task a known kind and what it needs', () => {
    for (const { id, test } of ENCOUNTERS.filter((encounter) => encounter.test)) {
      expect(['hold', 'hear', 'backwards'], id).toContain(test.kind);
      if (test.kind === 'hear')
        for (const { said, others } of test.words) expect(new Set([said, ...others]).size, id).toBe(3);
      if (test.kind === 'backwards') for (const text of test.texts) expect(text, id).toMatch(/^[A-Z ]+$/);
    }
  });

  it('has hundreds of different stories for one ghost, and every ending can be reached', () => {
    const random = seeded(7);
    const stories = new Set();
    const endings = new Set();
    // 3000 random players of the same ghost. A story is where they went, what they did and how it ended.
    for (let player = 0; player < 3000; player += 1) {
      let hunt = { ...engine.begin(random), ghost: 'hollis' };
      const story = [];
      while (hunt.phase !== 'ending') {
        const options = moves(hunt);
        const [action, value] = options[Math.floor(random() * options.length)];
        if (action !== 'guess') story.push(value?.text ?? value ?? action);
        hunt = engine.play(hunt, action, value, random);
      }
      stories.add(story.join('|'));
      endings.add(hunt.ending);
    }
    expect(stories.size).toBeGreaterThan(2900);
    expect([...endings].sort()).toEqual(Object.keys(ENDINGS).sort());
  });

  it('even the least varied hunt has more than 10,000 routes', () => {
    const always = (list) => list.filter(({ needs }) => !needs).length;
    const fewestChoices = Math.min(...ENCOUNTERS.map(({ choices }) => always(choices)));
    const trails = engine.begin(seeded(1)).trails.length;
    expect((trails * fewestChoices) ** engine.CLUES * always(FINALES)).toBeGreaterThan(10000);
  });
});

describe('what choices do', () => {
  const at = (state) => ({ ...engine.begin(seeded(1)), ...state });
  it.each([
    ['banish', true, -9, 'banished'],
    ['banish', false, 9, 'followed'],
    ['free', true, 2, 'freed'],
    ['free', true, 1, 'lingers'],
    ['free', false, 9, 'lingers'],
    ['befriend', true, 4, 'befriended'],
    ['befriend', true, 3, 'lingers'],
    ['befriend', false, 9, 'lingers'],
    ['trap', false, 0, 'trapped'],
    ['remember', false, 0, 'remembered'],
    ['run', true, 9, 'escaped'],
  ])('%s, named: %s, trust %i: %s', (finale, named, trust, ending) => {
    expect(engine.play(at({ phase: 'finale', named, trust }), 'finish', finale).ending).toBe(ending);
  });

  it('every choice changes trust by what it says, and hands over its item', () => {
    for (const { id, choices } of ENCOUNTERS)
      for (const choice of choices) {
        const after = engine.play(at({ phase: 'choose', encounter: id, trust: 3 }), 'choose', choice);
        expect(after.trust).toBe(3 + choice.trust);
        expect(after.items).toEqual(choice.gives ? [choice.gives] : []);
      }
  });

  it('a task earns trust when passed and costs it when failed', () => {
    const { id } = ENCOUNTERS.find(({ test }) => test);
    const before = at({ phase: 'encounter', encounter: id, trust: 0 });
    expect(engine.play(before, 'test', true)).toMatchObject({ trust: 1, passed: true, phase: 'choose' });
    expect(engine.play(before, 'test', false)).toMatchObject({ trust: -1, passed: false, phase: 'choose' });
  });

  it('a choice that needs an item is offered only to those who have it', () => {
    const { id, choices } = ENCOUNTERS.find((encounter) => encounter.choices.some(({ needs }) => needs));
    const { needs } = choices.find((choice) => choice.needs);
    const without = engine.openChoices(at({ encounter: id }));
    const having = engine.openChoices(at({ encounter: id, items: [needs] }));
    expect(having.length).toBeGreaterThan(without.length);
    expect(engine.openFinales(at({})).map((finale) => finale.id)).not.toContain('trap');
  });

  it.each([
    [6, true, 0],
    [6, false, 1],
    [5, true, 1],
    [4, true, 1],
    [3, true, 2],
    [2, true, 2],
    [1, true, 3],
    [0, false, 3],
  ])('%i letters, named: %s: rank %i', (count, named, rank) => {
    expect(engine.rank({ won: Array(count).fill(0), named })).toBe(RANKS[rank].title);
  });

  it.each([
    [4, 'befriend'],
    [3, 'free'],
    [2, 'free'],
    [1, 'wary'],
    [0, 'wary'],
    [-1, 'angry'],
  ])('trust %i feels %s', (trust, mood) => expect(engine.mood({ trust })).toBe(MOODS[mood]));

  it('a second hunt has other encounters than the first', () => {
    const playOut = (hunt, random) => {
      let now = hunt;
      while (now.phase !== 'ending') now = engine.play(now, ...moves(now)[0], random);
      return now;
    };
    const first = playOut(engine.begin(seeded(3)), seeded(3));
    const second = playOut(engine.begin(seeded(4), first), seeded(4));
    expect(second.met.filter((id) => first.met.includes(id))).toEqual([]);
  });
});

describe('help for those who are stuck', () => {
  const at = (state) => ({ ...engine.begin(seeded(1)), place: 'fridge', phase: 'riddle', ...state });
  it('shows the hint when asked, and never takes back a wrong answer', () => {
    expect(engine.play(at({ misses: 0 }), 'hint').misses).toBe(engine.HINT_AFTER);
    expect(engine.play(at({ misses: 3 }), 'hint').misses).toBe(3);
  });
  it('counts wrong names, after which the letters slide into place', () => {
    let hunt = at({ phase: 'name' });
    for (let i = 0; i < engine.NAME_HELP_AFTER; i += 1) hunt = engine.play(hunt, 'name', 'zzz');
    expect(hunt).toMatchObject({ phase: 'name', nameMisses: engine.NAME_HELP_AFTER });
  });
  it('says how far a hunt is, on the dock', () => {
    expect(engine.progressText(null)).toBeNull();
    expect(engine.progressText(at({ clue: 2 }))).toBe('3/6');
    expect(engine.progressText(at({ clue: 6, phase: 'name' }))).toBe('6/6');
    expect(engine.progressText(at({ phase: 'ending' }))).toBeNull();
  });
});

describe('the ending', () => {
  const ended = (state) => ({ ...engine.begin(seeded(1)), ghost: 'hollis', phase: 'ending', ...state });
  it('reads well with and without a name', () => {
    expect(engine.endingText(ended({ named: true, ending: 'freed' }))).toMatch(/^HOLLIS looks/);
    for (const ending of Object.keys(ENDINGS)) {
      const text = engine.endingText(ended({ named: false, ending }));
      expect(text).not.toMatch(/\{name\}|[.!?] it |^it /);
    }
  });
  it('is remembered in the collection, and the next ghost is another one', () => {
    const found = engine.collection(['hollis:freed']);
    expect(found.find(({ ghost }) => ghost.id === 'hollis').titles).toEqual(['Set free']);
    for (let seed = 1; seed < 60; seed += 1)
      expect(engine.begin(seeded(seed), ended({ met: [] })).ghost).not.toBe('hollis');
  });
});

describe('playing', () => {
  const atRiddle = () => {
    const hunt = engine.begin(seeded(5));
    return engine.play(hunt, 'follow', hunt.trails[0]);
  };
  it('offers two trails in different parts of the house', () => {
    const { trails } = engine.begin(seeded(5));
    const zones = trails.map((id) => PLACES.find((place) => place.id === id).zone);
    expect(new Set(zones).size).toBe(2);
  });
  it('a wrong answer does not move on; giving up costs the letter', () => {
    let hunt = atRiddle();
    expect(engine.play(hunt, 'giveUp')).toBe(hunt);
    for (let i = 0; i < engine.GIVE_UP_AFTER; i += 1) hunt = engine.play(hunt, 'guess', 'zzzzzzzz');
    expect(hunt.phase).toBe('riddle');
    hunt = { ...engine.play(hunt, 'giveUp'), phase: 'aftermath' };
    expect(engine.letters(engine.play(hunt, 'onward'))).toEqual([null]);
  });
  it('shows the letter as soon as it is won', () => {
    const hunt = atRiddle();
    const after = engine.play(hunt, 'guess', engine.placeOf(hunt).answers[0], seeded(5));
    expect(engine.letters(hunt)).toEqual([]);
    expect(engine.letters(after)[0]).toMatch(/[A-Z]/);
  });
  it('a double tap does nothing the second time', () => {
    const hunt = engine.begin(seeded(5));
    const once = engine.play(hunt, 'follow', hunt.trails[0]);
    expect(engine.play(once, 'follow', hunt.trails[0])).toBe(once);
  });
  it('swapping clues never uses up the places still needed', () => {
    let hunt = atRiddle();
    for (let i = 0; i < 100; i += 1) hunt = engine.play(hunt, 'swap');
    while (hunt.phase !== 'ending') {
      if (hunt.phase === 'fork') expect(hunt.trails).toHaveLength(2);
      for (let i = 0; i < 100; i += 1) hunt = engine.play(hunt, 'swap');
      hunt = engine.play(hunt, ...moves(hunt)[0]);
    }
  });
  it('can be put away and taken up again at every step', () => {
    let hunt = engine.begin(seeded(9));
    while (hunt.phase !== 'ending') {
      const back = engine.resume(hydrateHunt(JSON.parse(JSON.stringify(hunt))));
      expect(back).toEqual(hunt);
      hunt = engine.play(hunt, ...moves(hunt)[0]);
    }
    expect(engine.letters(hunt).sort().join('')).toBe([...engine.ghostOf(hunt).name].sort().join(''));
  });
  it('refuses a saved hunt that makes no sense (fuzz)', () => {
    const phase = fc.constantFrom(
      'fork',
      'riddle',
      'encounter',
      'choose',
      'aftermath',
      'name',
      'finale',
      'ending',
    );
    const junk = fc.record({ ghost: fc.constant('hollis'), phase }, { withDeletedKeys: true });
    fc.assert(fc.property(fc.oneof(junk, fc.anything()), (raw) => engine.resume(hydrateHunt(raw)) === null));
    const good = engine.begin(seeded(5));
    expect(engine.resume(hydrateHunt({ ...good, ghost: 'removed' }))).toBeNull();
    expect(engine.resume(hydrateHunt({ ...good, trails: ['removed', 'fridge'] }))).toBeNull();
  });
});
