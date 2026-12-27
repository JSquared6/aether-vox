/**
 * Vibration. iPhones have no vibration support in the browser, so there this quietly does nothing.
 * Patterns are in milliseconds: a number, or [buzz, pause, buzz, ...].
 */
export const BUZZ = {
  tick: 8,
  arm: 12,
  toggle: 14,
  press: 20,
  calibrate: 25,
  secret: [20, 40, 20],
  manifest: [300, 80, 300, 80, 500],
};

let enabled = true;
export const setHapticsEnabled = (on) => {
  enabled = on;
};

export function haptic(pattern) {
  if (!enabled || typeof navigator.vibrate !== 'function') return;
  if (navigator.userActivation?.hasBeenActive === false) return; // Chrome refuses, and warns, before the first tap
  navigator.vibrate(pattern);
}
