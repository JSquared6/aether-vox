import { useRef, useState } from 'react';
import { clunk } from '../../audio/sounds.js';
import * as data from '../../data/index.js';
import { BUZZ, haptic } from '../../device/haptic.js';
import { focusOpenDialog } from '../../hooks/useDialog.js';
import { useDraft } from '../../hooks/useDraft.js';
import { useArmed } from '../../hooks/useArmed.js';
import { useSavedState } from '../../hooks/useData.js';
import { useTapePlayer } from '../../hooks/useTapePlayer.js';
import { formatDate, forDateInput } from '../format.js';
import { scrollSheetToTop } from '../scroll.js';
import BackupButtons from './BackupButtons.jsx';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Sheet from '../ui/Sheet.jsx';

/** @import { CaseDraft, CaseFile, Tape } from '../../data/schema.js' */
/** @import { Say } from '../../hooks/useMessage.js' */

const { LIMITS } = data;

/**
 * The form's text for a case that is already filed.
 *
 * @param {CaseFile} file
 * @returns {Required<CaseDraft>}
 */
const toForm = (file) => ({
  date: forDateInput(new Date(file.ts)),
  peak: file.peak.toFixed(1),
  spirit: file.spirit,
  notes: file.notes,
  tapeId: file.tapeId,
});

/**
 * The case the form describes.
 *
 * @param {Required<CaseDraft>} form
 * @param {CaseFile} [editing] the case being corrected, if any
 * @returns {CaseFile}
 */
const toCase = (form, editing) => ({
  id: editing?.id ?? data.newId('case'),
  ts: new Date(form.date).getTime(),
  peak: Number(form.peak.replace(',', '.')), // many countries type 3,2 rather than 3.2
  spirit: form.spirit.trim(),
  notes: form.notes.trim(),
  by: editing?.by ?? data.getState().profile.name,
  tapeId: form.tapeId,
});

const EMPTY = 'Write a spirit name or a note first.';

/**
 * The text in the case form and what filing it does.
 *
 * @param {object} options
 * @param {number} options.peakMg
 * @param {string} options.spirit
 * @param {CaseFile} [options.editing] the case being corrected, if any
 * @param {() => void} options.onDone
 * @param {Say} options.say
 */
function useCaseForm({ peakMg, spirit, editing, onDone, say }) {
  // Only what the user typed is kept as a draft, so the date, peak and spirit are always up to date.
  const fresh = { date: forDateInput(new Date()), peak: peakMg.toFixed(1), spirit, notes: '', tapeId: '' };
  const [edits, setEdits, forget] = useDraft(
    editing ? `case-${editing.id}` : 'case',
    editing ? {} : data.getState().caseDraft,
    editing ? undefined : data.setCaseDraft, // phones close background apps: a new case must survive that
  );
  const [problem, setProblem] = useState('');
  const form = { ...(editing ? toForm(editing) : fresh), ...edits };
  /**
   * Connects a field of the form to its input.
   *
   * @param {keyof CaseDraft} key
   */
  const bind = (key) => ({
    value: form[key],
    onChange: (/** @type {React.ChangeEvent<any>} */ event) => {
      setProblem('');
      setEdits({ ...edits, [key]: event.target.value });
    },
  });

  /** Saves the case. Returns false when it is empty; `problem` then says so. */
  const submit = () => {
    if (!form.spirit.trim() && !form.notes.trim()) {
      setProblem(EMPTY);
      return false;
    }
    const file = toCase(form, editing);
    const isFull = !editing && data.getState().cases.length >= LIMITS.cases;
    if (!(editing ? data.updateCase(file) : data.addCase(file))) {
      say(isFull ? 'CASE FILES ARE FULL · DELETE ONE FIRST' : 'CHECK THE DATE AND TIME');
      return true;
    }
    data.askPersistOnce();
    clunk();
    haptic(BUZZ.press);
    say(editing ? 'CASE UPDATED' : 'CASE FILED');
    forget(editing ? {} : { spirit: '' }); // the next case is probably another spirit
    onDone();
    return true;
  };
  const cancel = () => {
    forget({});
    onDone();
  };
  return { bind, submit, cancel, problem };
}

/**
 * Files a new case, or corrects one that is already filed.
 *
 * @param {{ tapes: Tape[] } & Parameters<typeof useCaseForm>[0]} props
 */
function CaseForm({ tapes, editing, ...rest }) {
  const { bind, submit, cancel, problem } = useCaseForm({ editing, ...rest });
  const notes = useRef(/** @type {any} */ (null));
  /** @param {React.FormEvent} event */
  const onSubmit = (event) => {
    event.preventDefault();
    if (!submit()) notes.current.focus();
  };
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2">
      <Field label="Date and time" type="datetime-local" required {...bind('date')} />
      <div className="grid grid-cols-2 gap-2">
        <Field
          label={
            <>
              Peak reading (<span className="normal-case">mG</span>)
            </>
          }
          inputMode="decimal"
          required
          pattern="[0-9]{1,2}([.,][0-9])?"
          onInvalid={(event) => event.currentTarget.setCustomValidity('Enter a number from 0 to 99.9')}
          onInput={(event) => event.currentTarget.setCustomValidity('')}
          {...bind('peak')}
        />
        <Field label="Spirit name" maxLength={LIMITS.spiritChars} placeholder="unknown" {...bind('spirit')} />
      </div>
      <Field
        ref={notes}
        as="textarea"
        label="Field notes"
        rows={3}
        maxLength={LIMITS.notesChars}
        placeholder="What did you see, hear or feel?"
        {...bind('notes')}
      />
      <p role="alert" className="text-sm text-amber-glow">
        {problem}
      </p>
      {tapes.length > 0 && (
        <Field as="select" label="Evidence tape" {...bind('tapeId')}>
          <option value="">None</option>
          {tapes.map((tape) => (
            <option key={tape.id} value={tape.id}>
              {tape.title || 'Untitled tape'}
            </option>
          ))}
        </Field>
      )}
      <Button type="submit" look="primary">
        {editing ? 'SAVE CHANGES' : 'FILE THIS CASE'}
      </Button>
      {editing && <Button onClick={cancel}>CANCEL</Button>}
    </form>
  );
}

/**
 * One filed case.
 *
 * @param {object} props
 * @param {CaseFile} props.file
 * @param {Tape | undefined} props.evidence
 * @param {() => void} props.onEdit
 * @param {Say} props.say
 */
function CaseCard({ file, evidence, onEdit, say }) {
  const { playing, toggle } = useTapePlayer(say);
  const [armed, onDelete] = useArmed(() => {
    data.removeCase(file.id);
    say('CASE DELETED');
    focusOpenDialog();
  });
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
      {evidence && (
        <Button className="self-start text-xs px-3" onClick={() => toggle(evidence, 'norm')}>
          {playing ? '■' : '▶'} EVIDENCE: {evidence.title || 'Untitled tape'}
        </Button>
      )}
      <div className="flex justify-end gap-2">
        <Button className="text-xs px-3" onClick={onEdit}>
          EDIT
        </Button>
        <Button look={armed ? 'danger' : 'plain'} className="text-xs px-3" onClick={onDelete}>
          {armed ? 'TAP AGAIN TO DELETE' : 'DELETE'}
        </Button>
      </div>
    </article>
  );
}

/**
 * Write up investigations and read old ones. Editing is a page of its own in the browser's history, so Back
 * returns to the list.
 *
 * @param {object} props
 * @param {Tape[]} props.tapes
 * @param {number} props.peakMg the present peak, for a new case
 * @param {string} props.spirit the last name heard, for a new case
 * @param {boolean} props.editPage whether the page for editing is open
 * @param {() => void} props.onEdit opens it
 * @param {() => void} props.onEditDone closes it
 * @param {() => void} props.onClose
 * @param {Say} props.say
 */
export default function CaseFiles({ tapes, peakMg, spirit, editPage, onEdit, onEditDone, onClose, say }) {
  useSavedState(); // re-render when a case is added or removed
  const [editingId, setEditingId] = useState(/** @type {string | null} */ (null));
  const [suggested] = useState(spirit); // a name heard later must not change the form under the user's hands
  const cases = data.sortedCases();
  const editing = editPage ? cases.find((file) => file.id === editingId) : undefined;

  /** @param {string} id */
  const edit = (id) => {
    setEditingId(id);
    onEdit();
    focusOpenDialog();
    scrollSheetToTop(); // the form is at the top
  };

  const finishEditing = () => {
    if (!editing) return;
    setEditingId(null);
    onEditDone();
  };

  return (
    <Sheet title={editing ? 'Edit case' : 'Case Files'} onClose={editing ? onEditDone : onClose}>
      {data.backupDue() && (
        <p className="notice">
          You have cases that are not backed up. Use Save a backup below to keep a copy.
        </p>
      )}
      <CaseForm
        key={editing?.id ?? 'new'}
        peakMg={peakMg}
        spirit={suggested}
        tapes={tapes}
        editing={editing}
        onDone={finishEditing}
        say={say}
      />
      <h3 className="dymo self-start">On file ({cases.length})</h3>
      {cases.length === 0 && <p className="text-sm text-paper/70">No cases yet. Go find something.</p>}
      {cases.map((file) => (
        <CaseCard
          key={file.id}
          file={file}
          evidence={tapes.find((tape) => tape.id === file.tapeId)}
          onEdit={() => edit(file.id)}
          say={say}
        />
      ))}
      <BackupButtons say={say} />
    </Sheet>
  );
}
