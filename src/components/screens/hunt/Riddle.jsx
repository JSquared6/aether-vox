import { useEffect, useRef, useState } from 'react';
import { TAUNTS } from '../../../content/hunt/encounters.js';
import { canSwap, GIVE_UP_AFTER, HINT_AFTER, placeOf } from '../../../hunt/engine.js';
import { useDraft } from '../../../hooks/useDraft.js';
import { isAnswer } from '../../../hunt/answers.js';
import Button from '../../ui/Button.jsx';
import Field from '../../ui/Field.jsx';

const NO_REPLY = '';

/**
 * What the ghost says to a wrong guess, and the hint. Above the answer box: below it, the phone's keyboard hides them.
 *
 * @param {object} props
 * @param {number} props.misses
 * @param {string | null} props.reply shown instead of the usual taunt; '' for none
 * @param {string} props.hint
 */
function Feedback({ misses, reply, hint }) {
  const box = useRef(/** @type {any} */ (null));
  useEffect(() => {
    if (misses > 0) box.current.scrollIntoView({ block: 'nearest' });
  }, [misses]);
  const taunt = TAUNTS[Math.min(misses, TAUNTS.length) - 1];
  return (
    <div ref={box} role="status" className="flex flex-col gap-2">
      {misses === 0 ? (
        <p className="text-sm">Go and find it. When you are standing there, type what it is.</p>
      ) : (
        <p className="text-sm text-amber-glow">{reply ?? taunt}</p>
      )}
      {misses >= HINT_AFTER && (
        <p className="notice">
          <strong>Hint:</strong> {hint}
          {misses >= GIVE_UP_AFTER && ' Still stuck? You can give up this letter, below.'}
        </p>
      )}
    </div>
  );
}

/**
 * One riddle and the box to answer it in.
 *
 * @param {import('../Hunt.jsx').HuntPartProps} props
 */
export default function Riddle({ hunt, act }) {
  const [text, setText, forget] = useDraft(`riddle-${hunt.place}`, '');
  const [reply, setReply] = useState(/** @type {string | null} */ (null)); // instead of the usual taunt
  const box = useRef(/** @type {any} */ (null));
  const { riddle, hint, almost } = placeOf(hunt);
  /** @param {React.FormEvent} event */
  const submit = (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    setReply(almost && isAnswer(text, almost.answers) ? almost.reply : null);
    act('guess', text);
    forget('');
    box.current?.focus({ preventScroll: true }); // ready for the next guess
  };
  const askForHint = () => {
    setReply(NO_REPLY);
    act('hint');
  };
  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <p className="riddle">{riddle}</p>
      <Feedback misses={hunt.misses} reply={reply} hint={hint} />
      <Field
        ref={box}
        label="I am at the..."
        value={text}
        onChange={(event) => setText(event.target.value)}
      />
      <Button type="submit" look="primary">
        I FOUND IT
      </Button>
      {hunt.misses < HINT_AFTER && <Button onClick={askForHint}>GIVE ME A HINT</Button>}
      {hunt.misses >= GIVE_UP_AFTER && <Button onClick={() => act('giveUp')}>GIVE UP THIS LETTER</Button>}
      {canSwap(hunt) && <Button onClick={() => act('swap')}>NOT IN MY HOME: SWAP IT</Button>}
    </form>
  );
}
