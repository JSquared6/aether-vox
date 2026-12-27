import { useState } from 'react';
import { clunk, ratchet } from '../../audio/sounds.js';
import { BUZZ, haptic } from '../../device/haptic.js';

const KNOB_TURN_DEG = 120;

/**
 * A metal toggle switch with a lamp.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {boolean} props.on
 * @param {(on: boolean) => void} props.onChange
 * @param {'amber' | 'red'} [props.lamp]
 * @param {string} props.help a key of GUIDE
 */
export function Toggle({ label, on, onChange, lamp = 'amber', help }) {
  const flip = () => {
    clunk();
    haptic(BUZZ.toggle);
    onChange(!on);
  };
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className="control"
      data-help={help}
      onClick={flip}
    >
      <span className={`lamp ${lamp} ${on ? 'on' : ''}`} />
      <span className="sw">
        <span className="collar brass" />
        <span className="lever" />
      </span>
      <span className="paper-label">{label}</span>
    </button>
  );
}

/**
 * The brass Zero Calibrate knob. It turns a little further with every tap.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {() => void} props.onTurn
 * @param {string} props.help a key of GUIDE
 */
export function Knob({ label, onTurn, help }) {
  const [turns, setTurns] = useState(0);
  const turn = () => {
    setTurns(turns + 1);
    ratchet();
    haptic(BUZZ.calibrate);
    onTurn();
  };
  return (
    <button type="button" aria-label={label} className="control" data-help={help} onClick={turn}>
      <span className="knob" style={{ transform: `rotate(${turns * KNOB_TURN_DEG}deg)` }} />
      <span className="paper-label">{label}</span>
    </button>
  );
}
