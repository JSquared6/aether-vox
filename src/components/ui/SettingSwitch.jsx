import { clunk, CLUNK } from '../../audio/sounds.js';
import Button from './Button.jsx';

/** A full-width on/off setting. */
export default function SettingSwitch({ label, on, onChange }) {
  const flip = () => {
    clunk(CLUNK.key);
    onChange(!on);
  };
  return (
    <Button
      role="switch"
      aria-checked={on}
      className="flex justify-between items-center px-3 text-sm"
      onClick={flip}
    >
      <span>{label}</span>
      <span className={on ? 'text-amber-glow' : 'text-paper/70'}>{on ? 'ON' : 'OFF'}</span>
    </Button>
  );
}
