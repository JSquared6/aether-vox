import { useState } from 'react';
import { clunk, ratchet } from '../../audio/sounds.js';
import { BUZZ, haptic } from '../../device/haptic.js';

const KNOB_TURN_DEG = 120;

/** A metal toggle switch with a lamp. `help` is a key in content/guide.js. */
export function Toggle({ label, on, onChange, lamp = 'amber', help }) {
  const flip = () => {
    clunk();
    haptic(BUZZ.toggle);
    onChange(!on);
  };
  return (
    <div className="flex flex-col items-center gap-1.5">
      <span className={`lamp ${lamp} ${on ? 'on' : ''}`} />
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        className="sw"
        data-help={help}
        onClick={flip}
      >
        <span className="collar brass" />
        <span className="lever" />
      </button>
      <span className="paper-label">{label}</span>
    </div>
  );
}

/** The brass Zero Calibrate knob. It turns a little further with every tap. */
export function Knob({ label, onTurn, help }) {
  const [turns, setTurns] = useState(0);
  const turn = () => {
    setTurns(turns + 1);
    ratchet();
    haptic(BUZZ.calibrate);
    onTurn();
  };
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        type="button"
        aria-label={label}
        className="knob"
        data-help={help}
        style={{ transform: `rotate(${turns * KNOB_TURN_DEG}deg)` }}
        onClick={turn}
      />
      <span className="paper-label">{label}</span>
    </div>
  );
}
