import { useEffect, useRef, useState } from 'react';
import { APP_VERSION, eraseAll, setSetting, storageInfo } from '../../../data/index.js';
import { useSavedState } from '../../../hooks/useData.js';
import { exportBackup } from '../../exportBackup.js';
import { formatMegabytes } from '../../format.js';
import Button from '../../ui/Button.jsx';
import SettingSwitch from '../../ui/SettingSwitch.jsx';
import BackupButtons from '../BackupButtons.jsx';

/** On/off settings: the key in the saved record, and its label. */
const SWITCHES = [
  { key: 'flashing', label: 'Flashing lights' },
  { key: 'haptics', label: 'Vibration' },
  { key: 'keepAwake', label: 'Keep screen on' },
];

function StorageInfo() {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    storageInfo().then(setInfo);
  }, []);
  if (!info) return null;
  return (
    <p className="text-sm text-paper/70">
      Version {APP_VERSION}. Using {formatMegabytes(info.usage)}.{' '}
      {info.persisted ? 'Your data is protected.' : 'Install the app or save a backup to protect your data.'}
    </p>
  );
}

function EraseEverything({ say }) {
  const [asking, setAsking] = useState(false);
  const question = useRef(null);
  useEffect(() => {
    if (asking) question.current.scrollIntoView({ block: 'end' });
  }, [asking]);
  const erase = async () => {
    await eraseAll();
    location.reload(); // start over exactly like a first visit
  };
  if (!asking)
    return (
      <Button className="text-xs" onClick={() => setAsking(true)}>
        ERASE EVERYTHING &amp; START OVER
      </Button>
    );
  return (
    <div ref={question} role="alert" className="panel p-3 flex flex-col gap-2">
      <p className="text-sm">
        This deletes every case, tape, script and setting on this phone, and your name.{' '}
        <b>It cannot be undone.</b>
      </p>
      <Button className="text-xs" onClick={async () => say(await exportBackup())}>
        SAVE A BACKUP FIRST
      </Button>
      <div className="grid grid-cols-2 gap-2">
        <Button className="text-xs" onClick={() => setAsking(false)}>
          CANCEL
        </Button>
        <Button look="danger" className="text-xs" onClick={erase}>
          YES, ERASE
        </Button>
      </div>
    </div>
  );
}

export default function SettingsTab({ say }) {
  const { settings } = useSavedState();
  return (
    <>
      {SWITCHES.map(({ key, label }) => (
        <SettingSwitch key={key} label={label} on={settings[key]} onChange={(on) => setSetting(key, on)} />
      ))}
      <BackupButtons say={say} />
      <StorageInfo />
      <EraseEverything say={say} />
    </>
  );
}
