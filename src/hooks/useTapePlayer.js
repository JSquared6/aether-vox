import { useEffect, useState } from 'react';
import { decodeTape, playClip, stopPlayback } from '../audio/evp.js';
import { isMuted } from '../audio/sounds.js';

/** @import { PlaybackMode } from '../content/playback.js' */
/** @import { Tape } from '../data/schema.js' */

/**
 * @typedef {object} TapePlayer
 * What a screen needs to play tapes.
 * @property {PlaybackMode['id'] | null} playing the mode being played, or null
 * @property {(tape: Tape, mode: PlaybackMode['id']) => Promise<void>} toggle plays a tape, or stops it when it already
 *   plays in this mode
 */

/**
 * Plays tapes on a screen, one at a time, and stops when the screen closes.
 *
 * @param {import('./useMessage.js').Say} say
 * @returns {TapePlayer}
 */
export function useTapePlayer(say) {
  const [playing, setPlaying] = useState(/** @type {PlaybackMode['id'] | null} */ (null));
  useEffect(() => stopPlayback, []);

  /**
   * Plays a tape, or stops it when it already plays in this mode.
   *
   * @param {Tape} tape
   * @param {PlaybackMode['id']} mode
   */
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
