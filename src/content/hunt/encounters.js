/**
 * What the player meets after finding a place. Every encounter ends in a choice, and choices have consequences.
 *
 * @module
 */

/**
 * @typedef {object} Choice
 * Something the player can do. At least two choices of an encounter must need nothing.
 * @property {string} text on the button
 * @property {string} result what happens then
 * @property {number} trust what the ghost thinks of it: above 0 is kind
 * @property {string} [gives] a key of ITEMS that the player wins
 * @property {string} [needs] a key of ITEMS without which the choice is not offered
 */
/**
 * @typedef {{ kind: 'hold' } | { kind: 'hear', words: { said: string, others: string[] }[] } | { kind: 'backwards',
 *   texts: string[] }} Task
 * A task before the choice. Passing it earns trust, failing costs some. Each hunt uses one of the `words` or `texts`.
 *  - hold: keep a thumb on the plate
 *  - hear: which word did the Spirit Box say? `others` are the wrong answers
 *  - backwards: read a message written from right to left
 */
/**
 * @typedef {object} Encounter
 * One meeting with the ghost.
 * @property {string} id
 * @property {number} act when it may happen: 1 (early), 2 (middle) or 3 (late)
 * @property {string} text
 * @property {Task} [test]
 * @property {Choice[]} choices
 */
/**
 * Things a player can win. They open choices later on and in the finale.
 *
 * @type {Record<string, string>}
 */
export const ITEMS = {
  candle: 'Candle stub',
  key: 'Rusty key',
  photo: 'Old photograph',
  bell: 'Silver bell',
};

/**
 * Everything that can be met on the way.
 *
 * @type {Encounter[]}
 */
export const ENCOUNTERS = [
  {
    id: 'cold',
    act: 1,
    text: 'The air turns cold and your breath shows. Something small is standing just past the light.',
    choices: [
      { text: 'Say hello', result: 'The cold draws back a little, surprised.', trust: 1 },
      { text: 'Tell it to leave', result: 'The cold leans in until your teeth hurt.', trust: -1 },
      {
        text: 'Search where it stood',
        result: 'On the floor is a candle stub, warm, as if just blown out.',
        trust: 0,
        gives: 'candle',
      },
    ],
  },
  {
    id: 'thumb',
    act: 1,
    text: 'A pale shape drifts closer. It wants to know if you are brave. Keep perfectly still.',
    test: { kind: 'hold' },
    choices: [
      { text: 'Smile at it', result: 'It tries to smile too. It has forgotten how.', trust: 1 },
      { text: 'Stare it down', result: 'It looks away first. It will remember that.', trust: -1 },
      {
        text: 'Hold out your hand',
        result: 'Something cold and heavy drops into it: a rusty key.',
        trust: 0,
        gives: 'key',
      },
    ],
  },
  {
    id: 'whisper',
    act: 1,
    text: 'The Spirit Box crackles, though you never switched it on. It says one word.',
    test: {
      kind: 'hear',
      words: [
        { said: 'CELLAR', others: ['CANDLE', 'CRADLE'] },
        { said: 'HOLLOW', others: ['HELLO', 'HARROW'] },
        { said: 'STAIRS', others: ['STARS', 'STORIES'] },
      ],
    },
    choices: [
      {
        text: 'Whisper the word back',
        result: 'A sigh, right beside your ear. It has been heard at last.',
        trust: 1,
      },
      { text: 'Laugh at it', result: 'The static laughs too, one second later.', trust: -1 },
    ],
  },
  {
    id: 'picture',
    act: 1,
    text: 'An old photograph slides out from the shadows. The face in it has been scratched away.',
    choices: [
      {
        text: 'Pick it up carefully',
        result: 'You keep it safe. Something in the dark hums a lullaby.',
        trust: 1,
        gives: 'photo',
      },
      { text: 'Slide it back', result: 'It slides out again. Then it is gone.', trust: 0 },
      { text: 'Turn it face down', result: 'A door bangs somewhere. That was rude.', trust: -1 },
    ],
  },
  {
    id: 'note',
    act: 2,
    text: 'Writing appears on the glass of your unit, one letter at a time. It is the wrong way round.',
    test: { kind: 'backwards', texts: ['FIND ME', 'I AM LOST', 'WAIT FOR ME'] },
    choices: [
      {
        text: 'Promise that you will',
        result: 'The letters fade slowly, like a held breath let go.',
        trust: 1,
      },
      {
        text: 'Ask what you get for it',
        result: 'A silver bell rolls to your feet. A bargain, then.',
        trust: -1,
        gives: 'bell',
      },
      {
        text: 'Wipe the glass clean',
        result: 'The words come back, smaller, and harder to look at.',
        trust: -1,
      },
    ],
  },
  {
    id: 'dark',
    act: 2,
    text: 'The light on the meter dies. In the dark somebody is crying, very quietly.',
    choices: [
      {
        text: 'Sit down and wait with it',
        result: 'The crying slows. For a while you are not alone, and nor is it.',
        trust: 1,
      },
      {
        text: 'Light the candle',
        result: 'In the glow you see a tired, kind face. It nods to you.',
        trust: 2,
        needs: 'candle',
      },
      { text: 'Back away', result: 'The crying stops at once. That is worse.', trust: -1 },
    ],
  },
  {
    id: 'box',
    act: 2,
    text: 'There is a small locked box where no box was before. Something inside it knocks.',
    choices: [
      {
        text: 'Open it with the rusty key',
        result: 'A silver bell, and a long breath out. It thanks you.',
        trust: 2,
        needs: 'key',
        gives: 'bell',
      },
      { text: 'Knock back', result: 'Two knocks. You answer. It is a game, and it likes games.', trust: 1 },
      { text: 'Shake it hard', result: 'Something breaks inside. Nothing knocks any more.', trust: -2 },
    ],
  },
  {
    id: 'behind',
    act: 2,
    text: 'You feel it standing behind you. If you move now, it will know that you know.',
    test: { kind: 'hold' },
    choices: [
      {
        text: 'Turn round slowly',
        result: 'Nobody. But an old photograph lies where it stood.',
        trust: 0,
        gives: 'photo',
      },
      { text: 'Ask what it needs', result: 'A long quiet. "My name," says the dark.', trust: 1 },
      { text: 'Spin round and shout', result: 'It shouts back in your own voice.', trust: -1 },
    ],
  },
  {
    id: 'song',
    act: 3,
    text: 'Every sound in the house stops. Then the static forms a single word.',
    test: { kind: 'hear', words: [{ said: 'REMEMBER', others: ['SEPTEMBER', 'SURRENDER'] }] },
    choices: [
      { text: 'Say: I will remember you', result: 'All around you, the house breathes in.', trust: 2 },
      {
        text: 'Say: you should be gone',
        result: 'The word repeats, louder, and it is not asking.',
        trust: -2,
      },
    ],
  },
  {
    id: 'face',
    act: 3,
    text: 'It steps into the light. You can see the wall through it, and the hole where its name should be.',
    choices: [
      {
        text: 'Show it the photograph',
        result: 'It touches the scratched face. "That was me."',
        trust: 2,
        needs: 'photo',
      },
      { text: 'Bow politely', result: 'It bows back, much lower than a body can.', trust: 1 },
      { text: 'Demand its name', result: 'Its mouth opens far too wide. No name comes out.', trust: -1 },
    ],
  },
  {
    id: 'warning',
    act: 3,
    text: 'The needle swings hard over. A message scratches itself across the dial, backwards.',
    test: { kind: 'backwards', texts: ['SAY MY NAME', 'WHO AM I', 'NEARLY THERE'] },
    choices: [
      { text: 'Say: I am close', result: 'The scratching softens to a tap, like fingers waiting.', trust: 1 },
      {
        text: 'Ring the silver bell',
        result: 'It flinches. Now you know that the bell can hold it.',
        trust: -1,
        needs: 'bell',
      },
      {
        text: 'Pretend you cannot read it',
        result: 'It writes it again. On your side of the glass.',
        trust: -1,
      },
    ],
  },
  {
    id: 'deal',
    act: 3,
    text: '"Give me something," it says, "and I will give you something." Its hand is open.',
    choices: [
      {
        text: 'Give it a kind word',
        result: 'It closes its hand round the word and keeps it. You find a silver bell in yours.',
        trust: 1,
        gives: 'bell',
      },
      { text: 'Give it nothing', result: 'The hand stays open. It has waited longer than this.', trust: 0 },
      { text: 'Lie to it', result: 'Every ghost can hear a lie. The room gets smaller.', trust: -2 },
    ],
  },
  {
    id: 'marbles',
    act: 1,
    text: 'A marble rolls out of the dark and stops against your foot. Then another.',
    choices: [
      { text: 'Roll one back', result: 'A delighted clatter. It has not had a playmate in years.', trust: 1 },
      { text: 'Keep them', result: 'You count four. A small voice says: "There were five."', trust: -1 },
      {
        text: 'Look where they came from',
        result: 'Behind the skirting board: a rusty key.',
        trust: 0,
        gives: 'key',
      },
    ],
  },
  {
    id: 'draught',
    act: 1,
    text: 'A thin breath of air blows across your neck, in and out, in and out.',
    test: { kind: 'hold' },
    choices: [
      { text: 'Breathe along with it', result: 'In. Out. For a moment you share one breath.', trust: 1 },
      { text: 'Blow back', result: 'A gasp. Nobody has ever dared to do that.', trust: -1 },
      {
        text: 'Feel for the gap',
        result: 'No gap. Only a candle stub, set there for somebody.',
        trust: 0,
        gives: 'candle',
      },
    ],
  },
  {
    id: 'humming',
    act: 1,
    text: 'Somebody is humming, three notes, always the same three. They stop before the fourth.',
    choices: [
      { text: 'Hum the fourth note', result: 'Silence. Then, very softly, applause.', trust: 1 },
      { text: 'Ask for silence', result: 'The humming goes on inside your own head.', trust: -1 },
    ],
  },
  {
    id: 'shadow',
    act: 2,
    text: 'You raise your hand. Your shadow does not. It is looking at you.',
    choices: [
      { text: 'Wave to it', result: 'After a long moment, it waves back.', trust: 1 },
      {
        text: 'Light the candle',
        result: 'Now there are two shadows, standing close together, like friends.',
        trust: 2,
        needs: 'candle',
      },
      { text: 'Step on it', result: 'Something hisses. You feel it in your heel.', trust: -1 },
    ],
  },
  {
    id: 'letter',
    act: 2,
    text: 'A folded letter lies on the floor. It is addressed to whoever is brave enough.',
    test: { kind: 'backwards', texts: ['HELP ME', 'DO NOT GO', 'IT WAS DARK'] },
    choices: [
      {
        text: 'Write an answer',
        result: 'Your words sink into the paper, as if it were drinking them.',
        trust: 1,
      },
      {
        text: 'Look inside the envelope',
        result: 'An old photograph with the face scratched away.',
        trust: 0,
        gives: 'photo',
      },
      { text: 'Tear it up', result: 'The pieces crawl back together. They do not forgive you.', trust: -2 },
    ],
  },
  {
    id: 'knocks',
    act: 2,
    text: 'The static on your unit clears its throat. It has been practising a word.',
    test: {
      kind: 'hear',
      words: [
        { said: 'LONELY', others: ['ONLY', 'LOVELY'] },
        { said: 'HIDDEN', others: ['HAUNTED', 'KITCHEN'] },
        { said: 'WINTER', others: ['WINDOW', 'WHISPER'] },
      ],
    },
    choices: [
      {
        text: 'Tell it that it spoke well',
        result: 'The static crackles warmly, like a small fire.',
        trust: 1,
      },
      { text: 'Switch it off', result: 'It is off. It was never on. It says the word again.', trust: -1 },
    ],
  },
  {
    id: 'chairs',
    act: 3,
    text: 'An empty chair turns, slowly, until it faces you. Somebody has made you a place.',
    choices: [
      { text: 'Sit down', result: 'You sit together. It feels like the end of a long wait.', trust: 2 },
      { text: 'Stay standing', result: 'The chair waits. It is good at waiting.', trust: 0 },
      {
        text: 'Kick it over',
        result: 'It lands without a sound. That is so much worse than a crash.',
        trust: -2,
      },
    ],
  },
  {
    id: 'cornered',
    act: 3,
    text: 'It is right in front of you, close enough to count your eyelashes. It is counting them.',
    test: { kind: 'hold' },
    choices: [
      {
        text: 'Tell it your name',
        result: 'It repeats your name, twice, carefully. Now you are not strangers.',
        trust: 2,
      },
      {
        text: 'Ring the silver bell',
        result: 'The note hangs in the air, and it leans away from the sound.',
        trust: -1,
        needs: 'bell',
      },
      {
        text: 'Close your eyes',
        result: 'When you open them it is gone. A silver bell swings where it stood.',
        trust: 0,
        gives: 'bell',
      },
    ],
  },
  {
    id: 'portrait',
    act: 3,
    text: 'For one second every dark window and screen shows the same sad face, and it is not yours.',
    choices: [
      {
        text: 'Hold up the photograph',
        result: 'The faces match. All of them look away, ashamed to be seen crying.',
        trust: 2,
        needs: 'photo',
      },
      {
        text: 'Say: I can see you',
        result: 'The face almost smiles. Being seen is all it ever wanted.',
        trust: 1,
      },
      { text: 'Look away', result: 'That is what everybody does.', trust: -1 },
    ],
  },
];

/** What it says to a wrong answer: one line per miss, then the last one again. */
export const TAUNTS = [
  'Wrong. The needle twitches. Something giggles.',
  'Wrong again. It is enjoying this.',
  'No. It is standing closer now.',
  'Still wrong. It could tell you, for a price.',
];
