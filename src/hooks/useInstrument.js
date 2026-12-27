import { useEffect, useState } from 'react';
import { ensureAudio } from '../audio/context.js';
import { sweep } from '../audio/sounds.js';
import { startSpiritBox, stopSpiritBox } from '../audio/spiritBox.js';
import { BUZZ, haptic } from '../device/haptic.js';
import * as director from '../instrument/director.js';
import { setLive, zero } from '../instrument/emf.js';
import { startSensors, stopSensors } from '../instrument/sensors.js';

/**
 * @typedef {object} Instrument
 * The state of the unit's switches, and what they do.
 * @property {boolean} powered
 * @property {boolean} spiritOn
 * @property {boolean} live the meter runs; from haunting stage 2 on that is true even with the power off
 * @property {import('../instrument/director.js').HauntState} haunt
 * @property {(on: boolean) => void} togglePower the POWER switch
 * @property {(on: boolean) => void} toggleSpirit the SPIRIT BOX switch
 * @property {() => void} calibrate the ZERO CAL knob
 * @property {() => void} toggleHaunting the secret screw: starts the haunting or ends it
 * @property {() => void} startHaunting does nothing when one is under way
 * @property {() => void} stopHaunting does nothing when there is none
 */

const POWER_UP_SWEEP = { seconds: 0.9, volume: 0.25 };
const NEEDS_POWER = 'SWITCH POWER ON FIRST';

/** Starts the haunting, unless it is under way. */
const startHaunting = () => {
  if (!director.isActive()) director.arm();
};
/** Ends the haunting, if there is one. */
const stopHaunting = () => {
  if (director.isActive()) director.disarm();
};

/**
 * The unit's switches and the haunting.
 *
 * @param {import('./useMessage.js').Say} say
 * @returns {Instrument}
 */
export function useInstrument(say) {
  const [powered, setPowered] = useState(false);
  const [spiritOn, setSpiritOn] = useState(false);
  const [haunt, setHaunt] = useState({ stage: director.STAGE.none, flash: false });
  const live = powered || haunt.stage >= director.STAGE.oppression;

  useEffect(() => director.subscribe(setHaunt), []);
  useEffect(() => setLive(live), [live]);

  /**
   * The POWER switch. Switching off also stops the Spirit Box.
   *
   * @param {boolean} on
   */
  const togglePower = (on) => {
    ensureAudio();
    setPowered(on);
    if (on) {
      startSensors(); // must stay directly inside the tap: iPhones ask for permission here
      sweep(POWER_UP_SWEEP.seconds, POWER_UP_SWEEP.volume);
      say('WARMING UP…');
    } else {
      stopSensors();
      stopSpiritBox();
      setSpiritOn(false);
      say('POWER OFF');
    }
  };

  /**
   * The SPIRIT BOX switch, which needs power.
   *
   * @param {boolean} on
   */
  const toggleSpirit = (on) => {
    if (!powered) {
      say(NEEDS_POWER);
      return;
    }
    setSpiritOn(on);
    if (on) startSpiritBox();
    else stopSpiritBox();
    say(on ? 'LISTENING…' : 'SPIRIT BOX OFF');
  };

  /** The ZERO CAL knob, which needs power. */
  const calibrate = () => {
    if (!powered) {
      say(NEEDS_POWER);
      return;
    }
    zero();
    say('ZERO SET · PEAK CLEARED');
  };

  /** The secret screw. */
  const toggleHaunting = () => {
    haptic(BUZZ.arm); // the only sign that it worked
    if (director.isActive()) director.disarm();
    else director.arm();
  };

  return {
    powered,
    spiritOn,
    live,
    haunt,
    togglePower,
    toggleSpirit,
    calibrate,
    toggleHaunting,
    startHaunting,
    stopHaunting,
  };
}
