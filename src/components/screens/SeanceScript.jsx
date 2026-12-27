import { useState } from 'react';
import { getState, LIMITS, setSeance } from '../../data/index.js';
import { useOnLeave } from '../../hooks/useOnLeave.js';
import { count } from '../format.js';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Sheet from '../ui/Sheet.jsx';

/**
 * The hidden drawer: phrases the Spirit Box will say next.
 *
 * @param {{ onClose: () => void, say: import('../../hooks/useMessage.js').Say }} props
 */
export default function SeanceScript({ onClose, say }) {
  const [text, setText] = useState(() => getState().seance.join('\n'));
  useOnLeave(() => {
    if (text === getState().seance.join('\n')) return;
    setSeance(text.split('\n'));
    const { length } = getState().seance; // cleaned up and capped
    say(length > 0 ? `SCRIPT READY · ${count(length, 'line').toUpperCase()}` : 'SCRIPT EMPTY');
  });
  return (
    <Sheet title="Séance Script" onClose={onClose}>
      <p className="text-sm">
        One name or phrase per line, up to {LIMITS.seanceLines}. The Spirit Box says them in order, then goes
        back to random words.
      </p>
      <Field
        as="textarea"
        label="Say next"
        rows={7}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder={'Ebenezer\nWho lives in this house?\nCome closer'}
      />
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => setText('')}>CLEAR</Button>
        <Button look="primary" onClick={onClose}>
          DONE
        </Button>
      </div>
    </Sheet>
  );
}
