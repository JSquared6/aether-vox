/**
 * Messages between tabs that have the app open, so they never overwrite each other's work.
 *
 * @module
 */

/**
 * @typedef {{ saved?: number, erased?: boolean, tapes?: boolean }} TabMessage
 * What tabs tell each other: `saved` when the main record was saved (its time in ms), `erased` when everything was
 * deleted, `tapes` when the tape library changed.
 */
const CHANNEL_NAME = 'aethervox-sync';
/** @type {BroadcastChannel | null} */
let channel = null;

/**
 * Starts listening. Does nothing when already listening.
 *
 * @param {(message: TabMessage) => void} onMessage
 */
export function openChannel(onMessage) {
  if (channel || typeof BroadcastChannel === 'undefined') return; // older iPhones: the storage event still covers saves
  channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event) => onMessage(event.data ?? {});
}

/**
 * Sends a message to every other open tab.
 *
 * @param {TabMessage} message
 */
export const tellOtherTabs = (message) => channel?.postMessage(message);
