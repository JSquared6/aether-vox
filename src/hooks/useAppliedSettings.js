import { useEffect } from 'react';
import { setMuted } from '../audio/context.js';
import { awakeOff, awakeOn } from '../device/awake.js';
import { setHapticsEnabled } from '../device/haptic.js';
import { prefersReducedMotion } from '../device/platform.js';
import { setCameraLightAllowed, setFlashingAllowed } from '../instrument/director.js';

/**
 * Hands each saved setting to the module it controls, now and whenever it changes.
 *
 * @param {import('../data/schema.js').Settings} settings
 * @param {boolean} powered whether the unit is on
 */
export function useAppliedSettings(settings, powered) {
  useEffect(() => setMuted(!settings.sound), [settings.sound]);
  useEffect(() => setHapticsEnabled(settings.haptics), [settings.haptics]);
  useEffect(() => setFlashingAllowed(settings.flashing && !prefersReducedMotion()), [settings.flashing]);
  useEffect(() => setCameraLightAllowed(settings.cameraLight), [settings.cameraLight]);
  useEffect(() => {
    if (!powered || !settings.keepAwake) return undefined;
    awakeOn('power');
    return () => awakeOff('power');
  }, [powered, settings.keepAwake]);
}
