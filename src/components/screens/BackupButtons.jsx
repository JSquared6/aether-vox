import { useRef } from 'react';
import { canUndoImport, getState, importBackup, undoImport } from '../../data/index.js';
import { useArmed } from '../../hooks/useArmed.js';
import { useTapes } from '../../hooks/useData.js';
import { exportBackup } from '../exportBackup.js';
import { count } from '../format.js';
import Button from '../ui/Button.jsx';

/**
 * Save, restore and undo for the backup file.
 *
 * @param {{ say: import('../../hooks/useMessage.js').Say }} props
 */
export default function BackupButtons({ say }) {
  const picker = useRef(/** @type {any} */ (null));
  const hasSomethingToLose = useTapes().length > 0 || getState().cases.length > 0;
  const pickFile = () => picker.current.click();
  const [armed, askThenPick] = useArmed(pickFile);
  /** @param {React.ChangeEvent<HTMLInputElement>} event */
  const onFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // lets the same file be picked again
    if (!file) return;
    try {
      const cases = await importBackup(await file.text());
      say(`BACKUP RESTORED · ${count(cases, 'case').toUpperCase()}`);
    } catch (error) {
      say(error.message);
    }
  };
  const undo = async () => {
    try {
      await undoImport();
      say('RESTORE UNDONE');
    } catch (error) {
      say(error.message);
    }
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Button className="text-xs" onClick={async () => say(await exportBackup())}>
          SAVE A BACKUP
        </Button>
        <Button
          look={armed ? 'danger' : 'plain'}
          className="text-xs"
          onClick={hasSomethingToLose ? askThenPick : pickFile}
        >
          {armed ? 'REPLACE ALL? TAP AGAIN' : 'RESTORE A BACKUP'}
        </Button>
      </div>
      <input
        ref={picker}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        onChange={onFile}
        tabIndex={-1}
        aria-hidden="true"
      />
      {canUndoImport() && (
        <Button className="text-xs" onClick={undo}>
          UNDO RESTORE
        </Button>
      )}
      <p className="text-sm text-paper/70">
        A backup holds your cases, tapes, name, Spirit Box lines, hunt and the endings you found. Restoring
        one replaces those on this phone. You can undo that until you close the app.
      </p>
    </section>
  );
}
