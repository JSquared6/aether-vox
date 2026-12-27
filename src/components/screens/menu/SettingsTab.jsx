import { useEffect, useRef, useState } from 'react';
import { APP_VERSION, eraseAll, setSetting, storageInfo } from '../../../data/index.js';
import { isAndroid } from '../../../device/platform.js';
import { torchInit, torchRelease } from '../../../device/torch.js';
import { useSavedState } from '../../../hooks/useData.js';
import { exportBackup } from '../../exportBackup.js';
import { formatMegabytes } from '../../format.js';
import Button from '../../ui/Button.jsx';
import FlashingSwitch from '../../ui/FlashingSwitch.jsx';
import SettingSwitch from '../../ui/SettingSwitch.jsx';
import BackupButtons from '../BackupButtons.jsx';

/** On/off settings: the key in the saved record, and its label. */
const SWITCHES = [
  { key: 'haptics', label: 'Vibration' },
  { key: 'keepAwake', label: 'Keep screen on' },
];

/** Switching it on asks for the camera right away, so the question never comes as a surprise later. */
function CameraLightSwitch({ on, say }) {
  const change = async (wanted) => {
    if (wanted) {
      const found = await torchInit();
      torchRelease();
      if (!found) {
        say('NO CAMERA LIGHT, OR THE CAMERA WAS REFUSED');
        return;
      }
    }
    setSetting('cameraLight', wanted);
  };
  return (
    <div className="flex flex-col gap-1">
      <SettingSwitch label="Use the camera light" on={on} onChange={change} />
      <p className="text-sm text-paper/70">
        For special effects. Your phone asks to use the camera, but no pictures are taken.
      </p>
    </div>
  );
}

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
    if (!asking) return;
    question.current.scrollIntoView({ block: 'end' });
    question.current.focus({ preventScroll: true });
  }, [asking]);
  const erase = async () => {
    try {
      await eraseAll();
      location.reload(); // start over exactly like a first visit
    } catch {
      say('NOT EVERYTHING COULD BE ERASED · TRY AGAIN');
    }
  };
  if (!asking)
    return (
      <Button className="text-xs" onClick={() => setAsking(true)}>
        ERASE EVERYTHING &amp; START OVER
      </Button>
    );
  return (
    <div ref={question} tabIndex={-1} role="alert" className="panel p-3 flex flex-col gap-2">
      <p className="text-sm">
        This deletes every case, tape, script, hunt, ending and setting on this phone, and your name.{' '}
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
      <FlashingSwitch />
      {isAndroid() && settings.flashing && <CameraLightSwitch on={settings.cameraLight} say={say} />}
      {SWITCHES.map(({ key, label }) => (
        <SettingSwitch key={key} label={label} on={settings[key]} onChange={(on) => setSetting(key, on)} />
      ))}
      <BackupButtons say={say} />
      <StorageInfo />
      <EraseEverything say={say} />
    </>
  );
}
