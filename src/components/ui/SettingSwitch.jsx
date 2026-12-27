import { clunk, CLUNK } from '../../audio/sounds.js';
import Button from './Button.jsx';

/**
 * A full-width on/off setting.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.on
 * @param {(on: boolean) => void} props.onChange
 */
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
