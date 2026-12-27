import { useEffect, useRef, useState } from 'react';
import { GUIDE } from '../../content/guide.js';
import { useSaveTrouble } from '../../hooks/useData.js';
import { useDialog } from '../../hooks/useDialog.js';
import { exportBackup } from '../exportBackup.js';
import { scrollUnitToTop } from '../scroll.js';
import Button from '../ui/Button.jsx';

/** @import { Say } from '../../hooks/useMessage.js' */

/**
 * Asks politely whether to update now. The new version is already downloaded.
 *
 * @param {{ onUpdate: () => void, onLater: () => void }} props
 */
function UpdateNotice({ onUpdate, onLater }) {
  return (
    <div role="alertdialog" aria-label="Update available" className="notice-card panel">
      <p className="text-sm">
        <b>A new version of Aether Vox is ready.</b> Update now? It takes a moment, your cases and tapes stay
        safe, and we will show you what is new.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button className="text-sm" onClick={onLater}>
          LATER
        </Button>
        <Button look="primary" className="text-sm" onClick={onUpdate}>
          UPDATE
        </Button>
      </div>
    </div>
  );
}

/** @type {Record<string, string>} */
const SAVE_TROUBLE_TEXT = {
  unreadable:
    'Your saved cases could not be opened. They are still on this phone, but nothing new is being saved. Check for an app update, then try again.',
  full: 'Your phone is out of space, so nothing new is being saved. Save a backup now, then free some space.',
  failed: 'Saving is not working. Save a backup now so nothing is lost.',
  mirror: 'Your phone is almost out of space. Save a backup soon.',
};

/**
 * Warns when saving fails. A dismissed warning stays away until the problem changes.
 *
 * @param {{ say: Say }} props
 */
export function SaveWarning({ say }) {
  const trouble = useSaveTrouble();
  const [dismissed, setDismissed] = useState(
    /** @type {import('../../data/store.js').SaveStatus | null} */ (null),
  );
  if (!trouble || trouble === dismissed) return null;
  const kind = trouble.level === 'failed' && trouble.quota ? 'full' : trouble.level;
  return (
    <div role="alert" className="notice-card panel">
      <p className="text-sm">{SAVE_TROUBLE_TEXT[kind]}</p>
      <div className="grid grid-cols-2 gap-2">
        <Button className="text-sm" onClick={() => setDismissed(trouble)}>
          DISMISS
        </Button>
        {kind !== 'unreadable' && (
          <Button look="primary" className="text-sm" onClick={async () => say(await exportBackup())}>
            SAVE A BACKUP
          </Button>
        )}
      </div>
    </div>
  );
}

/**
 * Help mode's explanation card.
 *
 * @param {object} props
 * @param {string | null} props.topic a key of GUIDE, or null before the first tap
 * @param {() => void} props.onDone
 */
export function HelpCard({ topic, onDone }) {
  const card = useRef(/** @type {any} */ (null));
  useDialog(card, onDone);
  useEffect(() => {
    scrollUnitToTop(); // the card then covers only the meter
  }, []);
  const { title, text } = GUIDE[topic ?? ''] ?? {
    title: 'Help mode',
    text: 'Tap any control to learn what it does. Nothing will switch on.',
  };
  return (
    <div ref={card} tabIndex={-1} role="status" className="notice-card help-card panel">
      <h2 className="paper-label title self-start">{title}</h2>
      <p className="text-sm">{text}</p>
      <Button look="primary" className="text-sm" onClick={onDone}>
        DONE
      </Button>
    </div>
  );
}

/**
 * Offers shown over the unit when no screen is open: an update first, otherwise installing the app.
 *
 * @param {object} props
 * @param {import('../../hooks/useAppUpdate.js').Updater} props.updater
 * @param {(() => void) | null} props.onInstall null when there is nothing to offer
 * @param {() => void} props.onNotNow puts the install offer away
 */
export function UnitNotices({ updater, onInstall, onNotNow }) {
  if (updater.updateReady) return <UpdateNotice onUpdate={updater.update} onLater={updater.later} />;
  if (!onInstall) return null;
  return (
    <div className="install-chip">
      <button type="button" className="dymo px-4" onClick={onInstall}>
        INSTALL APP
      </button>
      <button type="button" className="dymo w-12" aria-label="Not now" onClick={onNotNow}>
        ✕
      </button>
    </div>
  );
}

/**
 * Why a recording failed and what to do about it. Stays until it is dismissed.
 *
 * @param {{ text: string, onDone: () => void }} props
 */
export function RecordingProblem({ text, onDone }) {
  const card = useRef(/** @type {any} */ (null));
  useDialog(card, onDone);
  return (
    <>
      <div className="scrim" onClick={onDone} />
      <div ref={card} tabIndex={-1} role="alert" className="notice-card panel">
        <h2 className="paper-label title">Recorder</h2>
        <p className="text-sm">{text}</p>
        <Button look="primary" className="text-sm" onClick={onDone}>
          OK
        </Button>
      </div>
    </>
  );
}

/**
 * The status line's message, repeated on top of an open screen that would otherwise hide it.
 *
 * @param {{ text: string | null }} props
 */
export function Toast({ text }) {
  return <div role="status">{text && <p className="toast notice">{text}</p>}</div>;
}
