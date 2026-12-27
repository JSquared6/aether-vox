import { useRef } from 'react';
import { canUndoImport, importBackup, undoImport } from '../../data/index.js';
import { exportBackup } from '../exportBackup.js';
import { count } from '../format.js';
import Button from '../ui/Button.jsx';

/** Save, restore and undo for the backup file. */
export default function BackupButtons({ say }) {
  const picker = useRef(null);
  const onFile = async (event) => {
    const [file] = event.target.files;
    event.target.value = ''; // lets the same file be picked again
    if (!file) return;
    try {
      const cases = await importBackup(await file.text());
      say(`BACKUP RESTORED · ${count(cases, 'case')}`);
    } catch (error) {
      say(error.message);
    }
  };
  const undo = async () => {
    await undoImport();
    say('RESTORE UNDONE');
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Button className="text-xs" onClick={async () => say(await exportBackup())}>
          SAVE A BACKUP
        </Button>
        <Button className="text-xs" onClick={() => picker.current.click()}>
          RESTORE A BACKUP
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
      <p className="text-xs text-paper/70">
        A backup holds your cases and tapes. Restoring one replaces the cases and tapes on this phone. You can
        undo it.
      </p>
    </section>
  );
}
