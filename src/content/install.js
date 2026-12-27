/**
 * How to put the app on the home screen, per kind of device.
 *
 * @module
 */

/**
 * The steps, by device.
 *
 * @type {Record<string, { label: string, steps: string[] }>}
 */
export const INSTALL_STEPS = {
  ios: {
    label: 'iPhone',
    steps: [
      'Open this page in Safari.',
      'Tap the Share button (a square with an arrow pointing up).',
      'Scroll down, tap "Add to Home Screen", then "Add".',
      'Open Aether Vox from your home screen.',
    ],
  },
  android: {
    label: 'Android',
    steps: [
      'Open this page in Chrome, Samsung Internet or Firefox.',
      'Tap the browser menu (⋮ or ≡).',
      'Tap "Install app" or "Add to Home screen", then confirm.',
      'Open Aether Vox from your home screen.',
    ],
  },
  desktop: {
    label: 'Computer',
    steps: [
      'Open this page in Chrome or Edge.',
      'Click the install icon at the right of the address bar.',
      'Open Aether Vox like any other app.',
    ],
  },
};
