import { useEffect, useRef, useState } from 'react';
import { ENDINGS } from '../../../content/hunt/endings.js';
import {
  ENDINGS_TO_FIND,
  endingText,
  ghostOf,
  letters,
  mood,
  lettersInPlace,
  NAME_HELP_AFTER,
  openFinales,
  rank,
} from '../../../hunt/engine.js';
import { TIMELINE } from '../../../instrument/director.js';
import Button from '../../ui/Button.jsx';
import Field from '../../ui/Field.jsx';
import Apparition from './Apparition.jsx';
import LetterTiles from './LetterTiles.jsx';

/** @import { SavedHunt } from '../../../data/schema.js' */
/** @import { HuntPartProps } from '../Hunt.jsx' */

/**
 * The letters are out of order: what is the name?
 *
 * @param {HuntPartProps} props
 */
export function NamePuzzle({ hunt, act }) {
  const [text, setText] = useState('');
  const helped = hunt.nameMisses >= NAME_HELP_AFTER;
  /** @param {React.FormEvent} event */
  const submit = (event) => {
    event.preventDefault();
    if (text.trim()) act('name', text);
  };
  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <p>
        These are the letters {hunt.won.length < hunt.order.length ? 'you found' : 'of its name'}, but the
        ghost has mixed them up. Put them in order.
      </p>
      <LetterTiles letters={helped ? lettersInPlace(hunt) : letters(hunt)} />
      <p className="notice">{ghostOf(hunt).about}</p>
      <Field label="Its name is..." value={text} onChange={(event) => setText(event.target.value)} />
      <p role="status" className="text-sm text-amber-glow">
        {hunt.nameMisses > 0 && 'That is not its name. The walls creak.'}
        {helped && ' The letters have slid into their places.'}
      </p>
      <Button type="submit" look="primary">
        SAY THE NAME
      </Button>
      <Button onClick={() => act('nameless')}>FACE IT WITHOUT A NAME</Button>
    </form>
  );
}

/**
 * What to do with the ghost in the end.
 *
 * @param {HuntPartProps & { onHaunt: () => void }} props
 */
export function FinalChoice({ hunt, act, onHaunt }) {
  const { name } = ghostOf(hunt);
  return (
    <>
      <Apparition near />
      <p>
        {hunt.named ? `"${name}," you say. It stops. It has not heard that name for a very long time.` : ''}
        {hunt.named ? '' : 'You do not know its name, and it knows that you do not.'} {mood(hunt)} What do you
        do?
      </p>
      <div className="grid gap-2">
        {openFinales(hunt).map(({ id, text }) => (
          <Button
            key={id}
            className="choice"
            onClick={() => {
              onHaunt();
              act('finish', id);
            }}
          >
            {text}
          </Button>
        ))}
      </div>
    </>
  );
}

/**
 * The haunting runs before the ending is told. It can be cut short.
 *
 * @param {{ onReveal: () => void }} props
 */
export function Suspense({ onReveal }) {
  const latest = useRef(onReveal);
  useEffect(() => {
    latest.current = onReveal;
  });
  useEffect(() => {
    const timer = setTimeout(() => latest.current(), TIMELINE.endMs);
    return () => clearTimeout(timer);
  }, []);
  return (
    <>
      <Apparition near />
      <p className="riddle text-center">The whole house holds its breath...</p>
      <Button onClick={onReveal}>SEE HOW IT ENDS</Button>
    </>
  );
}

/**
 * What became of the write-up. Nothing is said when an old ending is read again.
 *
 * @type {Record<string, string>}
 */
const FILED_TEXT = {
  yes: 'The hunt is written up in your Case Files.',
  full: 'Your Case Files are full, so this hunt was not written up.',
};

/**
 * How it ended, and ways to go on.
 *
 * @param {object} props
 * @param {SavedHunt} props.hunt
 * @param {string[]} props.endings every ending found so far
 * @param {'yes' | 'full'} [props.filed] what became of the write-up
 * @param {() => void} props.onAgain
 * @param {() => void} props.onCollection opens the list of ghosts and endings
 * @param {() => void} props.onClose
 */
export function Ending({ hunt, endings, filed, onAgain, onCollection, onClose }) {
  const { title, mood } = ENDINGS[hunt.ending];
  const ghost = ghostOf(hunt);
  return (
    <>
      <h3 className="riddle text-center">{title}</h3>
      <p>{endingText(hunt)}</p>
      <p className="scratched">“{ghost[mood]}”</p>
      <LetterTiles letters={hunt.named ? lettersInPlace(hunt) : letters(hunt)} />
      <p className="notice">
        <strong>{rank(hunt)}</strong>. {hunt.named ? ghost.about : 'You never said its name.'}{' '}
        {filed && FILED_TEXT[filed]}
      </p>
      <p className="text-sm">
        Endings found: {endings.length} of {ENDINGS_TO_FIND}. Another ghost is waiting, and other choices lead
        elsewhere.
      </p>
      <Button look="primary" onClick={onAgain}>
        HUNT AGAIN
      </Button>
      <p className="text-sm">The house rules stay the same: indoors, a light on, no climbing.</p>
      <Button onClick={onCollection}>GHOSTS AND ENDINGS</Button>
      <Button onClick={onClose}>BACK TO THE UNIT</Button>
    </>
  );
}
