import { useEffect, useState } from 'react';
import { getState, setSetting } from '../data/index.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const ASK_AGAIN_AFTER_MS = 14 * DAY_MS;

/**
 * The browser's own install dialog (Android and desktop Chrome). Returns { install, snoozed }.
 * `install` is null where the browser offers none (iPhone); `snoozed` is true for two weeks after it was used.
 */
export function useInstall() {
  const [offer, setOffer] = useState(null);
  useEffect(() => {
    const onOffer = (event) => {
      event.preventDefault(); // we show our own button at a better moment
      setOffer(event);
    };
    window.addEventListener('beforeinstallprompt', onOffer);
    return () => window.removeEventListener('beforeinstallprompt', onOffer);
  }, []);
  const install = () => {
    offer.prompt();
    setOffer(null);
    setSetting('installDismissed', Date.now());
  };
  const snoozed = Date.now() - getState().settings.installDismissed < ASK_AGAIN_AFTER_MS;
  return { install: offer ? install : null, snoozed };
}
