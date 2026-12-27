import { useEffect, useState } from 'react';
import { decodeTape, playClip, stopPlayback } from '../audio/evp.js';
import { isMuted } from '../audio/sounds.js';

/**
 * Plays tapes on a screen, one at a time, and stops when the screen closes.
 * Returns { playing, toggle(tape, mode) }: `playing` is the mode being played, or null.
 */
export function useTapePlayer(say) {
  const [playing, setPlaying] = useState(null);
  useEffect(() => stopPlayback, []);

  const toggle = async (tape, mode) => {
    if (playing === mode) {
      stopPlayback();
      return;
    }
    if (isMuted()) {
      say('SOUND IS OFF · FLIP THE SOUND SWITCH');
      return;
    }
    try {
      const seconds = playClip(await decodeTape(tape), mode, () => setPlaying(null));
      if (seconds > 0) setPlaying(mode);
      else say('SOUND IS BLOCKED · TAP AGAIN');
    } catch {
      say('THIS TAPE CANNOT BE READ');
    }
  };
  return { playing, toggle };
}
