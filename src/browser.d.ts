/**
 * Types for browser features that TypeScript does not know, because only some browsers have them.
 * Only for the type checker and the editor: nothing in here ends up in the app.
 */
/// <reference types="vite-plugin-pwa/client" />

/** The app's version, filled in from package.json by vite.config.js. */
declare const __APP_VERSION__: string;

interface Window {
  /** AudioContext on iPhones from before 2021. */
  webkitAudioContext?: typeof AudioContext;
  /** The real magnetic sensor. Chrome hides it behind a setting. */
  Magnetometer?: new (options: { frequency: number }) => EventTarget & {
    x: number;
    y: number;
    z: number;
    start(): void;
    stop(): void;
  };
}
interface Navigator {
  /** iPhones only (iOS 17 and later): how the app's sound mixes with other apps. */
  audioSession?: { type: string };
  /** iPhones only: true when opened from the home screen. */
  standalone?: boolean;
}
interface MediaTrackCapabilities {
  /** Android only: whether the camera's light can be switched. */
  torch?: boolean;
}
interface MediaTrackConstraintSet {
  torch?: boolean;
}
/** Chrome's offer to install the app. */
interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
}
interface WindowEventMap {
  beforeinstallprompt: BeforeInstallPromptEvent;
}
