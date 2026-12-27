import { setSetting } from '../../data/index.js';
import { STAGE } from '../../instrument/director.js';
import { Knob, Toggle } from './Controls.jsx';
import Dock from './Dock.jsx';
import Header from './Header.jsx';
import Meter from './Meter.jsx';
import TapeDeck from './TapeDeck.jsx';

/**
 * The whole instrument, from nameplate to dock.
 *
 * @param {object} props
 * @param {import('../../hooks/useInstrument.js').Instrument} props.instrument
 * @param {import('../../data/schema.js').Tape[]} props.tapes
 * @param {boolean} props.soundOn
 * @param {boolean} props.shaking whether the haunting may shake the unit
 * @param {string} props.status the text on the status line
 * @param {string | null} props.word what the Spirit Box is saying
 * @param {import('../../hooks/useMessage.js').Say} props.say
 * @param {boolean} props.covered another screen is on top, so nothing here can be tapped or read out
 * @param {((topic: string) => void) | null} props.onExplain help mode: taps explain a control instead of using it.
 *   null when it is off
 * @param {(layer: string) => void} props.onOpen
 * @param {() => void} props.onPlateHeld
 * @param {(text: string) => void} props.onProblem gets an explanation when recording fails
 */
export default function Unit({
  instrument,
  tapes,
  soundOn,
  shaking,
  status,
  word,
  say,
  covered,
  onExplain,
  onOpen,
  onPlateHeld,
  onProblem,
}) {
  const { powered, spiritOn, live, haunt } = instrument;
  const manifesting = haunt.stage === STAGE.manifestation;

  /** @param {React.MouseEvent<HTMLElement>} event */
  const explainInstead = (event) => {
    if (!onExplain) return;
    event.preventDefault();
    event.stopPropagation();
    const topic = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (event.target).closest('[data-help]')
    )?.dataset.help;
    if (topic) onExplain(topic);
  };

  return (
    <div className="unit walnut" inert={covered} onClickCapture={explainInstead}>
      <div className={`unit-body leather ${manifesting && shaking ? 'shaking' : ''}`}>
        <div className="unit-scroll">
          <Header onPlateHeld={onPlateHeld} onScrewTapped={instrument.toggleHaunting} />
          <Meter live={live} haunted={manifesting} word={word} />
          <section aria-label="Controls" className="panel p-2 control-row items-end shrink-0">
            <Toggle label="POWER" help="power" on={powered} onChange={instrument.togglePower} />
            <Knob label="ZERO CAL" help="zero" onTurn={instrument.calibrate} />
            <Toggle
              label="SPIRIT BOX"
              help="spirit"
              lamp="red"
              on={spiritOn}
              onChange={instrument.toggleSpirit}
            />
            <Toggle label="SOUND" help="sound" on={soundOn} onChange={(on) => setSetting('sound', on)} />
          </section>
          <TapeDeck tapes={tapes} live={live} say={say} onProblem={onProblem} />
        </div>
        <div role="status" className="status-line dymo">
          {status}
        </div>
        <Dock tapeCount={tapes.length} onOpen={onOpen} />
      </div>
    </div>
  );
}
