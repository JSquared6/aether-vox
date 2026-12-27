/**
 * Keeps the screen on. Several features may need that at once, so each gives its own reason and one
 * shared lock is held while any reason remains.
 */
const reasons = new Set();
let lock = null;
let requesting = false;

async function acquire() {
  if (lock || requesting || document.hidden || !navigator.wakeLock) return;
  requesting = true;
  try {
    const granted = await navigator.wakeLock.request('screen');
    granted.addEventListener('release', () => {
      if (lock === granted) lock = null; // the browser drops the lock whenever the app is hidden
    });
    lock = granted;
  } catch {
    // Refused (battery saver, for example): the screen simply sleeps as usual.
  }
  requesting = false;
  if (reasons.size === 0) release(); // no longer wanted by the time it was granted
}

function release() {
  lock?.release();
  lock = null;
}

export function awakeOn(reason) {
  reasons.add(reason);
  acquire();
}

export function awakeOff(reason) {
  reasons.delete(reason);
  if (reasons.size === 0) release();
}

document.addEventListener('visibilitychange', () => {
  if (reasons.size > 0) acquire();
});
