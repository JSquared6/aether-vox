import { useState } from 'react';
import { INSTALL_STEPS } from '../../content/install.js';
import { isAndroid, isInstalled, isIos } from '../../device/platform.js';
import Button from '../ui/Button.jsx';
import Sheet from '../ui/Sheet.jsx';
import Tabs, { TabPanel } from '../ui/Tabs.jsx';

const DEVICE_TABS = Object.entries(INSTALL_STEPS).map(([id, { label }]) => ({
  id,
  label: label.toUpperCase(),
}));

/**
 * Which steps to show first.
 *
 * @returns {string} a key of INSTALL_STEPS
 */
function detectDevice() {
  if (isIos()) return 'ios';
  return isAndroid() ? 'android' : 'desktop';
}

/**
 * How to put the app on the home screen.
 *
 * @param {{ onInstall: (() => void) | null }} props `onInstall` is null where the browser has no install button
 */
export function InstallGuide({ onInstall }) {
  const [device, setDevice] = useState(detectDevice);
  if (isInstalled()) return <p className="text-sm">Done: you are using the installed app.</p>;
  return (
    <>
      <p className="text-sm">
        Installed, it opens full screen and works <b>with no signal</b>. It also keeps your cases and tapes
        safe from being cleared.
      </p>
      {onInstall && (
        <Button look="primary" onClick={onInstall}>
          INSTALL NOW
        </Button>
      )}
      <Tabs name="install" tabs={DEVICE_TABS} active={device} onSelect={setDevice} />
      <TabPanel name="install">
        <ol className="list-decimal pl-5 text-sm flex flex-col gap-1">
          {INSTALL_STEPS[device].steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </TabPanel>
    </>
  );
}

/**
 * The same guide as a drawer, opened from the Menu.
 *
 * @param {{ onClose: () => void, onInstall: (() => void) | null }} props
 */
export default function InstallSheet({ onClose, onInstall }) {
  return (
    <Sheet title="How to install" onClose={onClose}>
      <InstallGuide onInstall={onInstall} />
    </Sheet>
  );
}
