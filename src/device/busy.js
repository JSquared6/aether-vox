/** "Busy" means the user is mid-task (recording, haunting). The app never offers an update then. */
const reasons = new Set();
const listeners = new Set();

export const isBusy = () => reasons.size > 0;

export function setBusy(reason, on) {
  if (on) reasons.add(reason);
  else reasons.delete(reason);
  listeners.forEach((listener) => listener(isBusy()));
}

export function onBusyChange(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
