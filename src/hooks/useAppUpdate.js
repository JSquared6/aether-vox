import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { isBusy, onBusyChange } from '../device/busy.js';

/**
 * @typedef {object} Updater
 * Whether a new version waits, and what to do about it.
 * @property {boolean} updateReady a new version waits; stays false while the user is mid-task
 * @property {() => void} update restarts the app with it
 * @property {() => void} later puts the question off until the app is next opened
 */

const CHECK_EVERY_MS = 30 * 60 * 1000;

/**
 * Registers the service worker (offline support) and watches for new versions. A new version downloads in the
 * background and waits: nothing changes until the user taps Update.
 *
 * @param {object} options
 * @param {() => void} options.onOfflineReady runs once, when the app can be used without a signal
 * @returns {Updater}
 */
export function useAppUpdate({ onOfflineReady }) {
  const [waiting, setWaiting] = useState(false);
  const busy = useSyncExternalStore(onBusyChange, isBusy);
  const applyUpdate = useRef(/** @type {((reload?: boolean) => Promise<void>) | null} */ (null));

  useEffect(() => {
    /** @type {ServiceWorkerRegistration | undefined} */
    let registration;
    let lastCheck = Date.now();
    applyUpdate.current = registerSW({
      onNeedRefresh: () => setWaiting(true),
      onOfflineReady,
      onRegisteredSW: (_url, registered) => {
        registration = registered;
      },
    });
    const checkOnReturn = () => {
      if (document.hidden || Date.now() - lastCheck < CHECK_EVERY_MS) return;
      lastCheck = Date.now();
      registration?.update().catch(() => {}); // offline: look again next time
    };
    document.addEventListener('visibilitychange', checkOnReturn);
    return () => document.removeEventListener('visibilitychange', checkOnReturn);
  }, [onOfflineReady]);

  return {
    updateReady: waiting && !busy,
    update: () => applyUpdate.current?.(true),
    later: () => setWaiting(false),
  };
}
