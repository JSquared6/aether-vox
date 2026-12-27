/**
 * "Busy" means the user is mid-task (recording, haunting). The app never offers an update then.
 *
 * @module
 */
/** @type {Set<string>} */
const reasons = new Set();
/** @type {Set<(busy: boolean) => void>} */
const listeners = new Set();

/**
 * Whether the user is in the middle of something.
 *
 * @returns {boolean}
 */
export const isBusy = () => reasons.size > 0;

/**
 * Starts or ends one reason for being busy.
 *
 * @param {string} reason
 * @param {boolean} on
 */
export function setBusy(reason, on) {
  if (on) reasons.add(reason);
  else reasons.delete(reason);
  listeners.forEach((listener) => listener(isBusy()));
}

/**
 * Calls `listener` whenever a reason comes or goes.
 *
 * @param {(busy: boolean) => void} listener
 * @returns {() => void} stops listening
 */
export function onBusyChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
