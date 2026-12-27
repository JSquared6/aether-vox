/** Which kind of device this is. Prefer feature detection; use these only where no feature test exists. */

// iPads report themselves as Macs, but Macs have no touch screen.
const isTouchMac = () => navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || isTouchMac();
export const isAndroid = () => /Android/i.test(navigator.userAgent);

/** True when opened from the home screen as an installed app. */
export const isInstalled = () =>
  navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/** True when the person asked their device for less motion. */
export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
