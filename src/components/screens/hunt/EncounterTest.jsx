import { useCallback, useEffect, useRef, useState } from 'react';
import { ensureAudio } from '../../../audio/context.js';
import { setRumble } from '../../../audio/drones.js';
import { clunk } from '../../../audio/sounds.js';
import { whisper } from '../../../audio/spiritBox.js';
import { BUZZ, haptic } from '../../../device/haptic.js';
import { setSetting } from '../../../data/index.js';
import { useSavedState } from '../../../hooks/useData.js';
import { isSameText } from '../../../hunt/answers.js';
import Button from '../../ui/Button.jsx';
import Field from '../../ui/Field.jsx';

/**
 * @typedef {(passed: boolean) => void} OnDone
 * Called once, when a task is over.
 */

const HOLD_SECONDS = 5;
const HOLD_MS = HOLD_SECONDS * 1000;
const HOLD_TICK_MS = 80;
/** Pause after letting go: without it the same tap would also press the choice that appears under the thumb. */
const LET_GO_MS = 700;
const HOLD_KEYS = [' ', 'Enter'];

/**
 * What the plate says.
 *
 * @param {number} progress
 * @param {boolean} letGo
 * @returns {string}
 */
function holdText(progress, letGo) {
  if (letGo) return 'YOU LET GO';
  return progress > 0 ? "DON'T LET GO" : 'HOLD HERE';
}

/**
 * Keep a thumb on the plate while the rumble grows. Letting go early fails.
 *
 * @param {{ onDone: OnDone }} props
 */
function HoldTest({ onDone }) {
  const [progress, setProgress] = useState(0);
  const [letGo, setLetGo] = useState(false);
  /** @type {React.RefObject<ReturnType<typeof setInterval> | undefined>} */
  const timer = useRef(undefined);

  const stop = useCallback(() => {
    clearInterval(timer.current);
    timer.current = undefined;
    setRumble(0);
  }, []);
  useEffect(() => stop, [stop]);
  useEffect(() => {
    if (!letGo) return undefined;
    const pause = setTimeout(onDone, LET_GO_MS, false);
    return () => clearTimeout(pause);
    // Once, after letting go: onDone is a new function at every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letGo]);

  const press = () => {
    if (timer.current !== undefined || letGo) return;
    ensureAudio();
    haptic(BUZZ.press);
    const startedAt = Date.now();
    timer.current = setInterval(() => {
      const share = Math.min(1, (Date.now() - startedAt) / HOLD_MS);
      setProgress(share);
      setRumble(share);
      if (share < 1) return;
      stop();
      haptic(BUZZ.secret);
      onDone(true);
    }, HOLD_TICK_MS);
  };
  const release = () => {
    if (timer.current === undefined) return;
    stop();
    setLetGo(true);
  };

  return (
    <>
      <p className="text-sm">Hold the plate for {HOLD_SECONDS} seconds, whatever happens.</p>
      <button
        type="button"
        className="hold-plate brass stamped"
        onPointerDown={press}
        onPointerUp={release}
        onPointerLeave={release}
        onPointerCancel={release}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => HOLD_KEYS.includes(event.key) && press()}
        onKeyUp={(event) => HOLD_KEYS.includes(event.key) && release()}
      >
        <span className="hold-fill" style={{ transform: `scaleX(${progress})` }} />
        <span className="relative">{holdText(progress, letGo)}</span>
      </button>
    </>
  );
}

/**
 * Hides every second letter: a clue for those who cannot hear the word.
 *
 * @param {string} word
 * @returns {string}
 */
const faint = (word) => [...word].map((letter, i) => (i % 2 === 0 ? letter : '·')).join(' ');

/**
 * The Spirit Box says a word; which one was it?
 *
 * @param {{ test: { said: string, others: string[] }, onDone: OnDone }} props
 */
function HearTest({ test, onDone }) {
  const [heard, setHeard] = useState(false);
  const { sound } = useSavedState().settings;
  const listen = () => {
    ensureAudio();
    whisper(test.said.toLowerCase());
    setHeard(true);
  };
  return (
    <>
      <Button onClick={listen}>{heard ? 'LISTEN AGAIN' : 'LISTEN'}</Button>
      {heard && (
        <>
          {!sound && (
            <>
              <p className="notice">The sound is off, so you only see part of it.</p>
              <Button onClick={() => setSetting('sound', true)}>TURN THE SOUND ON</Button>
            </>
          )}
          <p className="dymo self-center tracking-widest">{faint(test.said)}</p>
          <p className="text-sm">What did it say?</p>
          <div className="grid gap-2">
            {[test.said, ...test.others].sort().map((word) => (
              <Button
                key={word}
                onClick={() => {
                  clunk();
                  onDone(word === test.said);
                }}
              >
                {word}
              </Button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

/**
 * A message written backwards, to be typed the right way round.
 *
 * @param {{ test: { text: string }, onDone: OnDone }} props
 */
function BackwardsTest({ test, onDone }) {
  const [text, setText] = useState('');
  const [wrong, setWrong] = useState(false);
  /** @param {React.FormEvent} event */
  const submit = (event) => {
    event.preventDefault();
    if (isSameText(text, test.text)) onDone(true);
    else setWrong(true);
  };
  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <p className="scratched">{[...test.text].reverse().join('')}</p>
      <Field label="What does it say?" value={text} onChange={(event) => setText(event.target.value)} />
      <p role="status" className="text-sm text-amber-glow">
        {wrong && 'Not quite. Read it from right to left.'}
      </p>
      <Button type="submit" look="primary">
        ANSWER
      </Button>
      {wrong && <Button onClick={() => onDone(false)}>I CANNOT READ IT</Button>}
    </form>
  );
}

/** @type {Record<string, React.ComponentType<any>>} */
const TESTS = { hold: HoldTest, hear: HearTest, backwards: BackwardsTest };

/**
 * The task of an encounter.
 *
 * @param {{ test: import('../../../hunt/engine.js').HuntTask | undefined, onDone: OnDone }} props
 */
export default function EncounterTest({ test, onDone }) {
  if (!test) return null;
  const Test = TESTS[test.kind];
  return <Test test={test} onDone={onDone} />;
}
