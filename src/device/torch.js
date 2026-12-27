/**
 * The camera flashlight. Only Android browsers can switch it; elsewhere asking for the camera would
 * show a permission prompt for nothing, so we do not ask.
 */
import { isAndroid } from './platform.js';

let track = null;

/** Turns the camera on so the light can be used. Resolves false when there is no usable light. */
export async function torchInit() {
  if (track) return true;
  if (!isAndroid() || !navigator.mediaDevices) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
    });
    [track] = stream.getVideoTracks();
    if (track.getCapabilities?.().torch) return true;
  } catch {
    // No camera, or permission refused: the caller flashes the screen instead.
  }
  torchRelease();
  return false;
}

export async function torchSet(on) {
  try {
    await track?.applyConstraints({ advanced: [{ torch: on }] });
  } catch {
    // Another app took the camera: the light just stays as it is.
  }
}

/** Switches the camera off, which also puts the light out. */
export function torchRelease() {
  track?.stop();
  track = null;
}
