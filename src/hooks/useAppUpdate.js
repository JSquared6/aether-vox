import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';
import { isBusy, onBusyChange } from '../device/busy.js';

const CHECK_EVERY_MS = 30 * 60 * 1000;

/**
 * Registers the service worker (offline support) and watches for new versions.
 * A new version downloads in the background and waits: nothing changes until the user taps Update.
 * Returns { updateReady, update, later }. updateReady stays false while the user is mid-task.
 */
export function useAppUpdate({ onOfflineReady }) {
  const [waiting, setWaiting] = useState(false);
  const busy = useSyncExternalStore(onBusyChange, isBusy);
  const applyUpdate = useRef(null);

  useEffect(() => {
    let registration = null;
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
    update: () => applyUpdate.current(true),
    later: () => setWaiting(false),
  };
}
