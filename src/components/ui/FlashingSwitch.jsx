import { setSetting } from '../../data/index.js';
import { prefersReducedMotion } from '../../device/platform.js';
import { useSavedState } from '../../hooks/useData.js';
import SettingSwitch from './SettingSwitch.jsx';

/** The setting for flashing lights and shaking. A phone that asks for less motion always keeps it off. */
export default function FlashingSwitch() {
  const { settings } = useSavedState();
  if (prefersReducedMotion())
    return (
      <p className="notice">Flashing and shaking are off, because your phone asks apps for less motion.</p>
    );
  return (
    <SettingSwitch
      label="Flashing and shaking"
      on={settings.flashing}
      onChange={(on) => setSetting('flashing', on)}
    />
  );
}
