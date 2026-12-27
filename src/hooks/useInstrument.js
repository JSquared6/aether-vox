import { useEffect, useState } from 'react';
import { ensureAudio } from '../audio/context.js';
import { sweep } from '../audio/sounds.js';
import { startSpiritBox, stopSpiritBox } from '../audio/spiritBox.js';
import { BUZZ, haptic } from '../device/haptic.js';
import * as director from '../instrument/director.js';
import { setLive, zero } from '../instrument/emf.js';
import { startSensors, stopSensors } from '../instrument/sensors.js';

const POWER_UP_SWEEP = { seconds: 0.9, volume: 0.25 };
const NEEDS_POWER = 'SWITCH POWER ON FIRST';

const startHaunting = () => {
  if (!director.isActive()) director.arm();
};
const stopHaunting = () => {
  if (director.isActive()) director.disarm();
};

/**
 * The unit's switches and the haunting. `say(text)` shows a message on the status line.
 * `live` means the meter runs; from haunting stage 2 on that is true even with the power off.
 */
export function useInstrument(say) {
  const [powered, setPowered] = useState(false);
  const [spiritOn, setSpiritOn] = useState(false);
  const [haunt, setHaunt] = useState({ stage: director.STAGE.none, flash: false });
  const live = powered || haunt.stage >= director.STAGE.oppression;

  useEffect(() => director.subscribe(setHaunt), []);
  useEffect(() => setLive(live), [live]);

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

  const calibrate = () => {
    if (!powered) {
      say(NEEDS_POWER);
      return;
    }
    zero();
    say('ZERO SET · PEAK CLEARED');
  };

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
