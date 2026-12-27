/**
 * Where The Hunt can send a player.
 *
 * To add a place, copy an entry. `answers` are the words that count; small typing mistakes are forgiven.
 * SAFETY: only places a young teen can reach alone, indoors, standing on the floor. Never ask anyone to open, switch
 * on or climb anything risky. For the cooker the riddle says not to touch it.
 *
 * @module
 */

/**
 * @typedef {object} Place
 * Somewhere in the home that a riddle is about.
 * @property {string} id
 * @property {string} zone a key of ZONES; the two trails offered at a fork are always in different zones
 * @property {string[]} answers the words that count
 * @property {string} riddle
 * @property {string} hint
 * @property {string} arrival what happens when the player gets there
 * @property {string} [inside] the id of a place whose answers may also turn up in this one's, as "bed" in "under bed"
 * @property {{ answers: string[], reply: string }} [almost] a kinder reply to a guess that is nearly right
 */
/**
 * What the player sees at a fork. It must not give away the answer.
 *
 * @type {Record<string, string[]>}
 */
export const ZONES = {
  kitchen: ['Follow the smell of something burnt, long ago', 'Follow the clink of cups nobody is holding'],
  bedroom: ['Follow the sound of slow breathing', 'Follow the creak of somebody turning over'],
  living: [
    'Follow the murmur of voices in an empty room',
    'Follow the flicker you saw from the corner of your eye',
  ],
  hall: ['Follow the footsteps that stop when you stop', 'Follow the cold draught along the floor'],
  washroom: ['Follow the slow drip, drip, drip', 'Follow the damp smell of old stone'],
};

/**
 * Every place a riddle can be about.
 *
 * @type {Place[]}
 */
export const PLACES = [
  {
    id: 'fridge',
    zone: 'kitchen',
    answers: ['fridge', 'refrigerator', 'freezer', 'icebox'],
    riddle: 'I hum all night and keep things cold. Open me and I glow.',
    hint: 'Midnight snacks live here.',
    arrival: 'The hum drops to a groan, as if something behind the door were trying to speak.',
  },
  {
    id: 'microwave',
    zone: 'kitchen',
    answers: ['microwave'],
    riddle: 'A plate goes round inside me under a little light. I beep when I am done with you.',
    hint: 'It makes popcorn.',
    arrival: 'Its clock blinks once. For a moment it shows no time at all.',
  },
  {
    id: 'stove',
    zone: 'kitchen',
    answers: ['stove', 'cooktop', 'burner', 'oven', 'cooker', 'hob', 'range', 'stovetop'],
    riddle: 'I have a belly full of heat and rings on my head. Look at me, but do not touch.',
    hint: 'Dinner gets hot here.',
    arrival: 'It is stone cold. So why can you smell smoke?',
  },
  {
    id: 'sink',
    zone: 'kitchen',
    answers: ['sink', 'kitchen sink', 'basin', 'washbasin', 'tap', 'faucet'],
    riddle: 'I drink all day and never swallow for long. My one silver neck bends over me.',
    hint: 'Dirty dishes wait here.',
    arrival: 'Something deep in the drain says half of your name.',
  },
  {
    id: 'table',
    zone: 'kitchen',
    answers: ['table', 'kitchen table', 'dining table', 'dinner table'],
    riddle: 'Four legs, but I never walk. Everybody gathers round me and nobody asks me to eat.',
    hint: 'You sit at it.',
    arrival: 'One chair is pulled out. It was not like that before.',
  },
  {
    id: 'bin',
    zone: 'kitchen',
    answers: [
      'bin',
      'dustbin',
      'rubbish',
      'recycling',
      'trash',
      'trash can',
      'garbage',
      'garbage can',
      'rubbish bin',
      'wastebasket',
    ],
    riddle: 'Feed me what nobody wants. The fuller I am, the sooner I am carried out.',
    hint: 'You throw things away here.',
    arrival: 'The lid settles, as if something had just climbed in.',
  },
  {
    id: 'bed',
    zone: 'bedroom',
    answers: ['bed', 'bunkbed', 'mattress'],
    riddle: 'I have a head and a foot but no body, until you lend me yours each night.',
    hint: 'You dream here.',
    arrival: 'There is a dent in the covers, the size of someone small. It is still warm.',
  },
  {
    id: 'underbed',
    inside: 'bed',
    zone: 'bedroom',
    answers: [
      'under bed',
      'underneath bed',
      'below bed',
      'beneath bed',
      'under mattress',
      'beneath mattress',
    ],
    almost: { answers: ['bed'], reply: 'So close. But not on it. Lower.' },
    riddle: 'Below your dreams is a low, dark place where lost socks go. Look, if you dare.',
    hint: 'You sleep right above it.',
    arrival: 'Dust, a sock, and two small lights that go out when you look straight at them.',
  },
  {
    id: 'closet',
    zone: 'bedroom',
    answers: ['closet', 'wardrobe', 'cupboard', 'clothes', 'clothes cupboard', 'armoire'],
    riddle: 'I am full of people with no heads, hands or feet. They hang in the dark and wait to be chosen.',
    hint: 'What will you wear tomorrow?',
    arrival: 'The hangers are swinging. All of them. In time.',
  },
  {
    id: 'pillow',
    zone: 'bedroom',
    answers: ['pillow', 'cushion'],
    riddle: 'I hear every secret you mumble at night, and I am too soft to tell.',
    hint: 'Your head rests on it.',
    arrival: 'It smells of lavender. Nobody here owns lavender.',
  },
  {
    id: 'drawers',
    zone: 'bedroom',
    answers: ['drawers', 'drawer', 'draw', 'draws', 'chest', 'dresser', 'chest of drawers'],
    riddle: 'I have a chest but no heart. Pull my handles and my tongues slide out.',
    hint: 'Socks and T-shirts, folded away.',
    arrival: 'The bottom one is open a finger wide. Something inside slides back.',
  },
  {
    id: 'window',
    zone: 'bedroom',
    answers: ['window', 'window pane', 'windowsill'],
    almost: { answers: ['curtain', 'curtains', 'blinds'], reply: 'Warmer. What is behind them?' },
    riddle:
      'By day you look through me. By night I show you your own face, and whoever stands behind it. Leave me shut.',
    hint: 'It is made of glass and lets the light in.',
    arrival: 'There is a small handprint in the dust. It waves.',
  },
  {
    id: 'tv',
    zone: 'living',
    answers: ['tv', 'television', 'telly', 'tele', 'screen'],
    riddle: 'A black mirror that the whole family stares at. When I sleep, I still see you.',
    hint: 'You need the remote.',
    arrival: 'In the dark screen you can see the room behind you. It has one person too many.',
  },
  {
    id: 'couch',
    zone: 'living',
    answers: ['couch', 'sofa', 'armchair', 'recliner', 'futon', 'chair', 'settee', 'loveseat'],
    riddle: 'I have arms but never hug. I swallow coins, crumbs and remote controls.',
    hint: 'Everybody sits on it to watch a film.',
    arrival: 'The middle cushion sinks slowly, all by itself.',
  },
  {
    id: 'lamp',
    zone: 'living',
    answers: ['lamp', 'lampshade', 'light', 'light bulb'],
    riddle: 'I wear a shade, but never in the sun. When I go out, I stay exactly where I am.',
    hint: 'You switch it on when it gets dark.',
    arrival: 'The bulb ticks as it cools. You never switched it on.',
  },
  {
    id: 'bookshelf',
    zone: 'living',
    answers: ['bookshelf', 'shelves', 'bookcase', 'shelf', 'books', 'book shelf'],
    riddle: 'A thousand voices stand on me, side by side, and not one makes a sound until you open it.',
    hint: 'Stories stand here in a row.',
    arrival: 'One book has been turned back to front. Its pages are damp.',
  },
  {
    id: 'clock',
    zone: 'living',
    answers: ['clock', 'wall clock'],
    riddle: 'I have a face and two hands, but I cannot clap or smile. I run and never leave.',
    hint: 'Tick. Tock.',
    arrival: 'It ticks. Then it waits a little too long before the tock.',
  },
  {
    id: 'plant',
    zone: 'living',
    answers: ['plant', 'cactus', 'tree', 'house plant', 'houseplant', 'flower', 'flowers', 'plant pot'],
    riddle:
      'I am the only other living thing standing in this room. I drink, I reach for the light, I never scream.',
    hint: 'It sits in a pot and needs water.',
    arrival: 'Every leaf has turned to face you.',
  },
  {
    id: 'frontdoor',
    zone: 'hall',
    answers: ['front door', 'door', 'entrance', 'doorway'],
    riddle: 'Friends knock on me. Strangers try my handle. Do not open me. Just listen.',
    hint: 'It keeps the outside out.',
    arrival: 'Three knocks, very soft. They came from this side.',
  },
  {
    id: 'shoes',
    zone: 'hall',
    answers: ['shoes', 'shoe', 'shoe rack', 'boots', 'sneakers', 'trainers'],
    riddle: 'We come in pairs with tongues that cannot taste. We know everywhere you have been.',
    hint: 'You tie them before you go out.',
    arrival: 'One pair has been turned to face the wall.',
  },
  {
    id: 'coats',
    zone: 'hall',
    answers: ['coat', 'coats', 'jacket', 'jackets', 'coat rack', 'coat hook', 'coat hanger'],
    riddle: 'I hug you when it is cold and hang by my neck when it is not.',
    hint: 'You wear it over everything else.',
    arrival: 'One sleeve is still moving. In its pocket there is a scrap of old paper.',
  },
  {
    id: 'mirror',
    zone: 'washroom',
    answers: ['mirror', 'looking glass', 'reflection'],
    riddle: 'I show you a stranger who copies all you do. Tonight, watch for the moment they are late.',
    hint: 'You check your hair in it.',
    arrival: 'You blink. The other you does not.',
  },
  {
    id: 'shower',
    zone: 'washroom',
    answers: ['shower', 'bath', 'bathtub', 'tub', 'shower curtain'],
    riddle: 'I make my own rain, and only over one person at a time. Is somebody behind the curtain?',
    hint: 'You go in dirty and come out clean. Just look, and keep it dry.',
    arrival: 'It is empty and quite dry. But there are wet footprints, and they only lead in.',
  },
  {
    id: 'toilet',
    zone: 'washroom',
    answers: ['toilet', 'loo', 'lavatory', 'wc', 'bathroom', 'restroom'],
    riddle: 'The smallest throne in the house. Every king and queen here has to use it.',
    hint: 'It flushes.',
    arrival: 'The pipes knock three times. You knock twice. They answer.',
  },
  {
    id: 'towel',
    zone: 'washroom',
    answers: ['towel', 'towels', 'towel rail', 'towel rack'],
    riddle: 'The more I dry, the wetter I get.',
    hint: 'You reach for it with your eyes shut.',
    arrival: 'It is hanging in the shape of a person. You straighten it. You look back.',
  },
];
