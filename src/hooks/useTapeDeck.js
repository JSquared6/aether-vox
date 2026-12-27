import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureAudio, getAnalyser } from '../audio/context.js';
import { CLIP_SECONDS, decodeTape, playClip, recordClip, stopPlayback } from '../audio/evp.js';
import { clunk, isMuted } from '../audio/sounds.js';
import { PLAYBACK_MODES } from '../content/playback.js';
import { addTape, newId, nextTapeTitle } from '../data/index.js';
import { setBusy } from '../device/busy.js';
import { BUZZ, haptic } from '../device/haptic.js';
import { MS_PER_S } from '../time.js';

/** @import { PlaybackMode } from '../content/playback.js' */
/** @import { Tape } from '../data/schema.js' */
/** @import { Say } from './useMessage.js' */

/**
 * @typedef {'idle' | 'waiting' | 'recording' | 'playing'} Activity
 * What the deck is doing. 'waiting' is for the microphone.
 */
/**
 * @typedef {(activity: Activity, seconds: number | null) => void} SetActivity
 * Says what the deck does from now on, and how many seconds that takes (null when nobody knows).
 */
/**
 * @typedef {object} TapeDeckState
 * Everything TapeDeck.jsx needs to draw the recorder.
 * @property {Activity} activity
 * @property {number} progress 0 to 1, of the recording or playback
 * @property {number} secondsLeft of the recording
 * @property {PlaybackMode['id']} mode
 * @property {(mode: PlaybackMode['id']) => void} setMode chooses how PLAY plays
 * @property {Tape | undefined} chosen the tape that PLAY plays
 * @property {(id: string) => void} choose picks the tape that PLAY plays
 * @property {() => AnalyserNode | null} waterfallSource the microphone while recording, otherwise the unit's own sound
 * @property {() => void} record starts recording, or stops it
 * @property {() => void} play starts playing, or stops it
 */

const PROGRESS_EVERY_MS = 80;

/**
 * Counts 0 to 1 over `seconds` while they are not null.
 *
 * @param {number | null} seconds
 * @returns {number}
 */
function useProgress(seconds) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (seconds === null) return undefined;
    const startedAt = Date.now();
    const timer = setInterval(() => {
      setProgress(Math.min(1, (Date.now() - startedAt) / (seconds * MS_PER_S)));
    }, PROGRESS_EVERY_MS);
    return () => {
      clearInterval(timer);
      setProgress(0);
    };
  }, [seconds]);
  return progress;
}

/**
 * Records a clip and saves it as a tape.
 *
 * @param {object} options
 * @param {Tape[]} options.tapes
 * @param {Say} options.say
 * @param {(text: string) => void} options.onProblem gets an explanation when recording fails
 * @param {SetActivity} options.set
 * @param {(id: string) => void} options.onRecorded gets the new tape's id
 */
function useRecorder({ tapes, say, onProblem, set, onRecorded }) {
  /** @type {React.RefObject<AbortController | null>} */
  const stopRecording = useRef(null);
  /** @type {React.RefObject<AnalyserNode | null>} */
  const microphone = useRef(null);

  /**
   * The microphone opened (or closed, when null).
   *
   * @param {AnalyserNode | null} node
   */
  const onAnalyser = (node) => {
    microphone.current = node;
    if (!node) return;
    set('recording', CLIP_SECONDS);
    say('RECORDING · STAY QUIET', CLIP_SECONDS * MS_PER_S);
  };

  /**
   * Records and saves.
   *
   * @param {AbortSignal} signal
   */
  const recordTape = async (signal) => {
    const clip = await recordClip({ signal, onAnalyser });
    const { tape, kept } = await addTape({
      ...clip,
      id: newId('tape'),
      ts: Date.now(),
      title: nextTapeTitle(tapes),
    });
    onRecorded(tape.id);
    say(kept ? 'TAPE SAVED · PRESS PLAY' : 'TAPE KEPT ONLY UNTIL YOU CLOSE THE APP');
  };

  const start = async () => {
    stopPlayback();
    clunk();
    haptic(BUZZ.press);
    setBusy('recording', true);
    set('waiting', null);
    say('WAITING FOR THE MICROPHONE…');
    const cancel = new AbortController();
    stopRecording.current = cancel;
    try {
      await recordTape(cancel.signal);
    } catch (error) {
      const cancelled = error.name === 'AbortError';
      say(cancelled ? 'CANCELLED' : 'NOT RECORDED');
      if (!cancelled) onProblem(error.message);
    }
    setBusy('recording', false);
    set('idle', null);
  };
  return { start, stop: () => stopRecording.current?.abort(), microphone };
}

/**
 * Plays a tape.
 *
 * @param {object} options
 * @param {Tape | undefined} options.chosen
 * @param {PlaybackMode['id']} options.mode
 * @param {Say} options.say
 * @param {SetActivity} options.set
 * @returns {() => Promise<void>}
 */
function usePlayback({ chosen, mode, say, set }) {
  const onEnd = () => {
    set('idle', null);
    say(null);
  };
  return async () => {
    if (!chosen) {
      say('NO TAPES YET · PRESS REC');
      return;
    }
    if (isMuted()) {
      say('SOUND IS OFF · FLIP THE SOUND SWITCH');
      return;
    }
    ensureAudio();
    clunk();
    haptic(BUZZ.press);
    try {
      const seconds = playClip(await decodeTape(chosen), mode, onEnd);
      if (seconds === 0) {
        say('SOUND IS BLOCKED · TAP AGAIN');
        return;
      }
      set('playing', seconds);
      const label = PLAYBACK_MODES.find(({ id }) => id === mode)?.label;
      say(`PLAYING ${label} · ${chosen.title || 'UNTITLED TAPE'}`, seconds * MS_PER_S);
    } catch {
      say('THIS TAPE CANNOT BE READ');
    }
  };
}

/**
 * What the tape recorder does; TapeDeck.jsx is what it looks like.
 *
 * @param {object} options
 * @param {Tape[]} options.tapes newest first
 * @param {Say} options.say
 * @param {(text: string) => void} options.onProblem gets an explanation when recording fails
 * @returns {TapeDeckState}
 */
export function useTapeDeck({ tapes, say, onProblem }) {
  const [activity, setActivity] = useState(/** @type {Activity} */ ('idle'));
  const [seconds, setSeconds] = useState(/** @type {number | null} */ (null)); // length of what is running now
  const [mode, setMode] = useState(PLAYBACK_MODES[0].id);
  const [chosenId, setChosenId] = useState(/** @type {string | null} */ (null));
  const progress = useProgress(seconds);
  const chosen = tapes.find((tape) => tape.id === chosenId) ?? tapes[0];

  /** @type {SetActivity} */
  const set = (what, length) => {
    setActivity(what);
    setSeconds(length);
  };
  const recorder = useRecorder({ tapes, say, onProblem, set, onRecorded: setChosenId });
  const startPlaying = usePlayback({ chosen, mode, say, set });

  /** What the waterfall draws: the microphone while recording, otherwise the unit's own sound. */
  const { microphone } = recorder;
  const waterfallSource = useCallback(() => microphone.current ?? getAnalyser(), [microphone]);

  return {
    activity,
    progress,
    secondsLeft: Math.ceil((1 - progress) * CLIP_SECONDS),
    mode,
    setMode,
    chosen,
    choose: setChosenId,
    waterfallSource,
    record: activity === 'recording' || activity === 'waiting' ? recorder.stop : recorder.start,
    play: activity === 'playing' ? stopPlayback : startPlaying,
  };
}
