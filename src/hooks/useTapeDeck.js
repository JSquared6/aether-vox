import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureAudio, getAnalyser } from '../audio/context.js';
import { CLIP_SECONDS, decodeTape, playClip, recordClip, stopPlayback } from '../audio/evp.js';
import { clunk, isMuted } from '../audio/sounds.js';
import { PLAYBACK_MODES } from '../content/playback.js';
import { addTape, newId, nextTapeTitle } from '../data/index.js';
import { setBusy } from '../device/busy.js';
import { BUZZ, haptic } from '../device/haptic.js';
import { MS_PER_S } from '../time.js';

const PROGRESS_EVERY_MS = 80;

/** Counts 0 to 1 over `seconds` while they are not null. */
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

/** Records a clip and saves it as a tape. `set(activity, seconds)` says what the deck is doing now. */
function useRecorder({ tapes, say, onProblem, set, onRecorded }) {
  const stopRecording = useRef(null);
  const microphone = useRef(null);

  const onAnalyser = (node) => {
    microphone.current = node;
    if (!node) return;
    set('recording', CLIP_SECONDS);
    say('RECORDING · STAY QUIET', CLIP_SECONDS * MS_PER_S);
  };

  /** Records and saves. Throws an Error whose message can be shown, or an AbortError when cancelled. */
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
    stopRecording.current = new AbortController();
    try {
      await recordTape(stopRecording.current.signal);
    } catch (error) {
      const cancelled = error.name === 'AbortError';
      say(cancelled ? 'CANCELLED' : 'NOT RECORDED');
      if (!cancelled) onProblem(error.message);
    }
    setBusy('recording', false);
    set('idle', null);
  };
  return { start, stop: () => stopRecording.current.abort(), microphone };
}

/** Plays `chosen` in `mode`. `set` is as in useRecorder(). */
function usePlayback({ chosen, mode, say, set }) {
  const onEnd = () => {
    set('idle', null);
    say(null);
  };
  /** Why nothing can be played now, or null. */
  const obstacle = () => {
    if (!chosen) return 'NO TAPES YET · PRESS REC';
    return isMuted() ? 'SOUND IS OFF · FLIP THE SOUND SWITCH' : null;
  };
  return async () => {
    if (obstacle()) {
      say(obstacle());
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
      const { label } = PLAYBACK_MODES.find(({ id }) => id === mode);
      say(`PLAYING ${label} · ${chosen.title || 'UNTITLED TAPE'}`, seconds * MS_PER_S);
    } catch {
      say('THIS TAPE CANNOT BE READ');
    }
  };
}

/**
 * What the tape recorder does; TapeDeck.jsx is what it looks like.
 * `onProblem(text)` is called with an explanation when recording fails.
 * `activity` is 'idle', 'waiting' (for the microphone), 'recording' or 'playing'.
 */
export function useTapeDeck({ tapes, say, onProblem }) {
  const [activity, setActivity] = useState('idle');
  const [seconds, setSeconds] = useState(null); // length of what is running now
  const [mode, setMode] = useState(PLAYBACK_MODES[0].id);
  const [chosenId, setChosenId] = useState(null);
  const progress = useProgress(seconds);
  const chosen = tapes.find((tape) => tape.id === chosenId) ?? tapes[0];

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
