/**
 * Keeps the screen on. Several features may need that at once, so each gives its own reason and one
 * shared lock is held while any reason remains.
 *
 * @module
 */
/** @type {Set<string>} */
const reasons = new Set();
/** @type {WakeLockSentinel | null} */
let lock = null;
let requesting = false;

/** Asks for the lock, unless it is held, being asked for or not possible. */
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

/** Lets the screen sleep again. */
function release() {
  lock?.release();
  lock = null;
}

/**
 * Keeps the screen on.
 *
 * @param {string} reason who needs it; the same one is given to awakeOff()
 */
export function awakeOn(reason) {
  reasons.add(reason);
  acquire();
}

/**
 * Drops one reason. The screen may sleep once none is left.
 *
 * @param {string} reason
 */
export function awakeOff(reason) {
  reasons.delete(reason);
  if (reasons.size === 0) release();
}

document.addEventListener('visibilitychange', () => {
  if (reasons.size > 0) acquire();
});
