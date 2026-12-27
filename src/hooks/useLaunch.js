import { useEffect } from 'react';
import { entriesSince } from '../content/changelog.js';
import * as data from '../data/index.js';
import { isInstalled } from '../device/platform.js';

/**
 * The screen to show at launch, or null to go straight to the unit.
 *
 * @param {import('../data/schema.js').AppState} saved
 * @returns {string | null}
 */
function launchScreen({ settings, lastSeenVersion }) {
  if (!settings.landingSeen && !isInstalled()) return 'landing';
  if (!settings.tourDone) return 'tour';
  return lastSeenVersion && entriesSince(lastSeenVersion).length > 0 ? 'whatsnew' : null;
}

/**
 * Runs once when the app opens: loads the saved data and says what to show first.
 *
 * @param {(launch: { screen: string | null, updatedFrom: string }) => void} onReady `updatedFrom` is the version
 *   this phone last used, or '' on a first visit
 */
export function useLaunch(onReady) {
  useEffect(() => {
    data.startSync();
    data.load().then((saved) => {
      onReady({ screen: launchScreen(saved), updatedFrom: saved.lastSeenVersion });
      if (saved.lastSeenVersion !== data.APP_VERSION) data.setLastSeenVersion(data.APP_VERSION);
    });
  }, [onReady]);
}
