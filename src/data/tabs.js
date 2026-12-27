/** Messages between tabs that have the app open, so they never overwrite each other's work. */
const CHANNEL_NAME = 'aethervox-sync';
let channel = null;

/** Starts listening. `onMessage` receives { saved }, { erased } or { tapes }. */
export function openChannel(onMessage) {
  if (channel || typeof BroadcastChannel === 'undefined') return; // older iPhones: the storage event still covers saves
  channel = new BroadcastChannel(CHANNEL_NAME);
  channel.onmessage = (event) => onMessage(event.data ?? {});
}

export const tellOtherTabs = (message) => channel?.postMessage(message);
