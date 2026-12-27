import { useState } from 'react';
import { getState, LIMITS, setName } from '../../../data/index.js';
import { useOnLeave } from '../../../hooks/useOnLeave.js';
import Button from '../../ui/Button.jsx';
import Field from '../../ui/Field.jsx';

/**
 * The investigator's name.
 *
 * @param {{ say: import('../../../hooks/useMessage.js').Say }} props
 */
export default function ProfileTab({ say }) {
  const [text, setText] = useState(getState().profile.name);
  const [saved, setSaved] = useState(false);
  useOnLeave(() => setName(text)); // Back keeps the name too
  /** @param {React.FormEvent} event */
  const submit = (event) => {
    event.preventDefault();
    setName(text);
    setSaved(true);
    say('NAME SAVED');
  };
  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <Field
        label="Investigator name"
        value={text}
        maxLength={LIMITS.nameChars}
        autoCapitalize="words"
        placeholder="A nickname is fine"
        onChange={(event) => {
          setText(event.target.value);
          setSaved(false);
        }}
      />
      <Button type="submit" look="primary">
        {saved ? 'SAVED ✓' : 'SAVE NAME'}
      </Button>
      <p className="text-sm text-paper/70">
        Your name stays on this phone. It is written on each case you file.
      </p>
    </form>
  );
}
