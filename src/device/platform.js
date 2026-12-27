/**
 * Which kind of device this is. Prefer feature detection; use these only where no feature test exists.
 *
 * @module
 */

/**
 * iPads report themselves as Macs, but Macs have no touch screen.
 *
 * @returns {boolean}
 */
const isTouchMac = () => navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;

/**
 * Whether this is an iPhone or iPad.
 *
 * @returns {boolean}
 */
export const isIos = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || isTouchMac();
/**
 * Whether this is an Android device.
 *
 * @returns {boolean}
 */
export const isAndroid = () => /Android/i.test(navigator.userAgent);

/**
 * True when opened from the home screen as an installed app.
 *
 * @returns {boolean}
 */
export const isInstalled = () =>
  navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

/**
 * True when the person asked their device for less motion.
 *
 * @returns {boolean}
 */
export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
