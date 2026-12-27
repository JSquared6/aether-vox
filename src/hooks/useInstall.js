import { useEffect, useState } from 'react';
import { getState, setSetting } from '../data/index.js';

/**
 * @typedef {object} InstallOffer
 * What can be done with the browser's install dialog.
 * @property {(() => void) | null} install opens the dialog; null where the browser offers none (iPhone)
 * @property {() => void} snooze puts the offer away for two weeks
 * @property {boolean} snoozed whether it is put away; using it does that too
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const ASK_AGAIN_AFTER_MS = 14 * DAY_MS;

/**
 * The browser's own install dialog (Android and desktop Chrome).
 *
 * @returns {InstallOffer}
 */
export function useInstall() {
  const [offer, setOffer] = useState(/** @type {BeforeInstallPromptEvent | null} */ (null));
  useEffect(() => {
    /** @param {BeforeInstallPromptEvent} event */
    const onOffer = (event) => {
      event.preventDefault(); // we show our own button at a better moment
      setOffer(event);
    };
    window.addEventListener('beforeinstallprompt', onOffer);
    return () => window.removeEventListener('beforeinstallprompt', onOffer);
  }, []);
  const snooze = () => setSetting('installDismissed', Date.now());
  const install = () => {
    offer?.prompt();
    setOffer(null);
    snooze();
  };
  const snoozed = Date.now() - getState().settings.installDismissed < ASK_AGAIN_AFTER_MS;
  return { install: offer ? install : null, snooze, snoozed };
}
