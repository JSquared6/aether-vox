import { clunk } from '../../audio/sounds.js';
import { getState, LIMITS, setSeance } from '../../data/index.js';
import { useDraft } from '../../hooks/useDraft.js';
import { count } from '../format.js';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Sheet from '../ui/Sheet.jsx';

/** The hidden drawer: phrases the Spirit Box will say next. */
export default function SeanceScript({ onClose, say }) {
  const [text, setText, forget] = useDraft('seance', getState().seance.join('\n'));
  const save = () => {
    setSeance(text.split('\n'));
    const { seance } = getState(); // cleaned up and capped
    forget(seance.join('\n'));
    clunk();
    say(`SCRIPT READY · ${count(seance.length, 'line')}`);
    onClose();
  };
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
        <Button look="primary" onClick={save}>
          SAVE
        </Button>
      </div>
    </Sheet>
  );
}
