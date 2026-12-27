import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureAudio, getAnalyser } from '../audio/context.js';
import { CLIP_SECONDS, decodeTape, playClip, recordClip, stopPlayback } from '../audio/evp.js';
import { clunk, isMuted } from '../audio/sounds.js';
import { PLAYBACK_MODES } from '../content/playback.js';
import { addTape, newId, nextTapeTitle } from '../data/index.js';
import { setBusy } from '../device/busy.js';
import { BUZZ, haptic } from '../device/haptic.js';

const PROGRESS_EVERY_MS = 80;
const MS_PER_S = 1000;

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

/**
 * What the tape recorder does; TapeDeck.jsx is what it looks like.
 * `activity` is 'idle', 'waiting' (for the microphone), 'recording' or 'playing'.
 */
export function useTapeDeck(tapes, say) {
  const [activity, setActivity] = useState('idle');
  const [seconds, setSeconds] = useState(null); // length of what is running now
  const [mode, setMode] = useState(PLAYBACK_MODES[0].id);
  const [chosenId, setChosenId] = useState(null);
  const [problem, setProblem] = useState(null); // why recording failed, shown until dismissed
  const stopRecording = useRef(null);
  const microphone = useRef(null);
  const progress = useProgress(seconds);
  const chosen = tapes.find((tape) => tape.id === chosenId) ?? tapes[0];

  /** What the waterfall draws: the microphone while recording, otherwise the unit's own sound. */
  const waterfallSource = useCallback(() => microphone.current ?? getAnalyser(), []);

  const begin = (what, length) => {
    setActivity(what);
    setSeconds(length);
  };
  const finish = () => begin('idle', null);

  const onAnalyser = (node) => {
    microphone.current = node;
    if (!node) return;
    begin('recording', CLIP_SECONDS);
    say('RECORDING · STAY QUIET', CLIP_SECONDS * MS_PER_S);
  };

  const record = async () => {
    if (activity === 'recording' || activity === 'waiting') {
      stopRecording.current.abort();
      return;
    }
    stopPlayback();
    clunk();
    haptic(BUZZ.press);
    setBusy('recording', true);
    setProblem(null);
    begin('waiting', null);
    say('WAITING FOR THE MICROPHONE…');
    stopRecording.current = new AbortController();
    try {
      const clip = await recordClip({ signal: stopRecording.current.signal, onAnalyser });
      const tape = await addTape({
        ...clip,
        id: newId('tape'),
        ts: Date.now(),
        title: nextTapeTitle(tapes),
      });
      setChosenId(tape.id);
      say('TAPE SAVED · PRESS PLAY');
    } catch (error) {
      setProblem(error.message);
      say('NOT RECORDED');
    }
    setBusy('recording', false);
    finish();
  };

  const play = async () => {
    if (activity === 'playing') {
      stopPlayback();
      return;
    }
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
      const length = playClip(await decodeTape(chosen), mode, finish);
      if (length > 0) begin('playing', length);
      else say('SOUND IS BLOCKED · TAP AGAIN');
    } catch {
      say('THIS TAPE CANNOT BE READ');
    }
  };

  return {
    activity,
    progress,
    secondsLeft: Math.ceil((1 - progress) * CLIP_SECONDS),
    mode,
    setMode,
    chosen,
    choose: setChosenId,
    problem,
    clearProblem: () => setProblem(null),
    waterfallSource,
    record,
    play,
  };
}
