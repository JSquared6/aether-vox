import { clunk } from '../../audio/sounds.js';
import * as data from '../../data/index.js';
import { BUZZ, haptic } from '../../device/haptic.js';
import { useDraft } from '../../hooks/useDraft.js';
import { useArmed } from '../../hooks/useArmed.js';
import { useSavedState } from '../../hooks/useData.js';
import { formatDate, forDateInput } from '../format.js';
import BackupButtons from './BackupButtons.jsx';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Sheet from '../ui/Sheet.jsx';

const { LIMITS } = data;

function CaseForm({ peakMg, spirit, say }) {
  const blank = { date: forDateInput(new Date()), peak: peakMg.toFixed(1), spirit, notes: '' };
  const [form, setForm, forget] = useDraft('case', blank);
  const bind = (key) => ({
    value: form[key],
    onChange: (event) => setForm({ ...form, [key]: event.target.value }),
  });

  const submit = (event) => {
    event.preventDefault();
    const filed = data.addCase({
      id: data.newId('case'),
      ts: new Date(form.date).getTime(),
      peak: Number(form.peak.replace(',', '.')), // many countries type 3,2 rather than 3.2
      spirit: form.spirit.trim(),
      notes: form.notes.trim(),
      by: data.getState().profile.name,
    });
    if (!filed) {
      say('CASE FILES ARE FULL · DELETE ONE FIRST');
      return;
    }
    data.askPersistOnce();
    clunk();
    haptic(BUZZ.press);
    say('CASE FILED');
    forget({ ...blank, spirit: '' });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2">
      <Field label="Date and time" type="datetime-local" required {...bind('date')} />
      <div className="grid grid-cols-2 gap-2">
        <Field
          label="Peak reading"
          inputMode="decimal"
          required
          pattern="[0-9]{1,2}([.,][0-9])?"
          title="A number from 0 to 99.9"
          {...bind('peak')}
        />
        <Field label="Spirit name" maxLength={LIMITS.spiritChars} placeholder="unknown" {...bind('spirit')} />
      </div>
      <Field
        as="textarea"
        label="Field notes"
        rows={3}
        maxLength={LIMITS.notesChars}
        placeholder="What did you see, hear or feel?"
        {...bind('notes')}
      />
      <Button type="submit" look="primary">
        FILE THIS CASE
      </Button>
    </form>
  );
}

function CaseCard({ file }) {
  const [armed, onDelete] = useArmed(() => data.removeCase(file.id));
  return (
    <article className="panel p-3 flex flex-col gap-1">
      <div className="flex justify-between items-start gap-2">
        <h3 className="text-sm font-bold break-words min-w-0">{file.spirit || 'Unknown entity'}</h3>
        <span className="paper-label shrink-0">
          {file.peak.toFixed(1)} <span className="normal-case">mG</span>
        </span>
      </div>
      <p className="text-xs text-paper/70">{[formatDate(file.ts), file.by].filter(Boolean).join(' · ')}</p>
      {file.notes && <p className="text-sm whitespace-pre-wrap break-words">{file.notes}</p>}
      <Button className="self-end text-xs px-3" onClick={onDelete}>
        {armed ? 'TAP AGAIN TO DELETE' : 'DELETE'}
      </Button>
    </article>
  );
}

/** Write up investigations and read old ones. */
export default function CaseFiles({ onClose, peakMg, spirit, say }) {
  useSavedState(); // re-render when a case is added or removed
  const cases = data.sortedCases();
  return (
    <Sheet title="Case Files" onClose={onClose}>
      {data.backupDue() && (
        <p className="notice">
          You have cases that are not backed up. Use Save a backup below to keep a copy.
        </p>
      )}
      <CaseForm peakMg={peakMg} spirit={spirit} say={say} />
      <h3 className="dymo self-start">On file ({cases.length})</h3>
      {cases.length === 0 && <p className="text-sm text-paper/70">No cases yet. Go find something.</p>}
      {cases.map((file) => (
        <CaseCard key={file.id} file={file} />
      ))}
      <BackupButtons say={say} />
    </Sheet>
  );
}
