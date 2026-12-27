import { setSetting } from '../../data/index.js';
import { STAGE } from '../../instrument/director.js';
import { Knob, Toggle } from './Controls.jsx';
import Dock from './Dock.jsx';
import Header from './Header.jsx';
import Meter from './Meter.jsx';
import TapeDeck from './TapeDeck.jsx';

/**
 * The whole instrument, from nameplate to dock.
 *  - `instrument` comes from useInstrument(); `status` is the text on the status line,
 *    `word` what the Spirit Box is saying
 *  - `shaking`: whether the haunting may shake the unit
 *  - `covered`: another screen is on top, so nothing here can be tapped or read out
 *  - `onExplain(topic)`: help mode. Taps explain a control instead of using it. null when help mode is off.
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

  const explainInstead = (event) => {
    if (!onExplain) return;
    event.preventDefault();
    event.stopPropagation();
    const topic = event.target.closest('[data-help]')?.dataset.help;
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
