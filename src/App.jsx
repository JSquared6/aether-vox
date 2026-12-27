import { useCallback, useEffect, useState } from 'react';
import { clunk } from './audio/sounds.js';
import { setQuiet } from './audio/spiritBox.js';
import Screens from './components/Screens.jsx';
import HauntEffects from './components/instrument/HauntEffects.jsx';
import Unit from './components/instrument/Unit.jsx';
import { SaveWarning, Toast, UnitNotices } from './components/notices/Notices.jsx';
import { backupDue } from './data/index.js';
import { BUZZ, haptic } from './device/haptic.js';
import { useAppliedSettings } from './hooks/useAppliedSettings.js';
import { useAppUpdate } from './hooks/useAppUpdate.js';
import { useSavedState, useTapes } from './hooks/useData.js';
import { useInstall } from './hooks/useInstall.js';
import { useInstrument } from './hooks/useInstrument.js';
import { useLaunch } from './hooks/useLaunch.js';
import { useLayer } from './hooks/useLayer.js';
import { useMessage } from './hooks/useMessage.js';
import { useSpiritWords } from './hooks/useSpiritWords.js';

/** @import { ScreenInfo } from './components/Screens.jsx' */

const FIRST_RUN = ['landing', 'tour']; // no messages over these: they would hide the text

/**
 * The status line when there is nothing to report.
 *
 * @param {{ powered: boolean, spiritOn: boolean }} instrument
 * @param {string} name
 * @returns {string}
 */
function idleText({ powered, spiritOn }, name) {
  const doing = powered ? 'SCANNING' : 'STANDING BY · FLIP POWER';
  return [spiritOn ? 'LISTENING' : doing, name.toUpperCase()].filter(Boolean).join(' · ');
}

/** Puts the unit, the screens that open over it and the notices together. */
export default function App() {
  const { settings, profile } = useSavedState();
  const tapes = useTapes();
  const nav = useLayer();
  const { layer, open, start } = nav;
  const [message, say] = useMessage(layer);
  const { word, lastName } = useSpiritWords();
  const instrument = useInstrument(say);
  const { install, snooze, snoozed } = useInstall();
  const [ready, setReady] = useState(false); // false until the saved data is loaded
  const [info, setInfo] = useState(
    /** @type {ScreenInfo} */ ({ updatedFrom: '', helpTopic: null, recorderProblem: '' }),
  );
  /** Changes what the screens know. */
  const tell = useCallback(
    (/** @type {Partial<ScreenInfo>} */ news) => setInfo((known) => ({ ...known, ...news })),
    [],
  );

  const updater = useAppUpdate({ onOfflineReady: useCallback(() => say('READY TO WORK OFFLINE'), [say]) });
  useAppliedSettings(settings, instrument.powered);
  useLaunch(
    useCallback(
      (launch) => {
        setReady(true);
        tell({ updatedFrom: launch.updatedFrom });
        if (launch.screen === 'landing') start('landing');
        else if (launch.screen) open(launch.screen);
        if (backupDue()) say('TIME FOR A BACKUP · OPEN CASES');
      },
      [open, start, say, tell],
    ),
  );

  const { stopHaunting } = instrument;
  useEffect(() => {
    setQuiet(layer !== null);
    if (layer) stopHaunting(); // nobody should be startled or flashed at while reading or typing
  }, [layer, stopHaunting]);

  const openSeance = () => {
    clunk();
    haptic(BUZZ.secret);
    open('seance');
  };

  /**
   * Opens a card that says why recording failed.
   *
   * @param {string} text
   */
  const explainRecorder = (text) => {
    tell({ recorderProblem: text });
    open('recorder');
  };

  const helping = layer === 'help';
  return (
    <>
      <Unit
        instrument={instrument}
        tapes={tapes}
        soundOn={settings.sound}
        shaking={settings.flashing}
        status={message ?? word ?? idleText(instrument, profile.name)}
        word={word}
        say={say}
        covered={!ready || (layer !== null && !helping)}
        onExplain={helping ? (helpTopic) => tell({ helpTopic }) : null}
        onOpen={open}
        onPlateHeld={openSeance}
        onProblem={explainRecorder}
      />
      <Screens
        nav={nav}
        install={install}
        instrument={instrument}
        tapes={tapes}
        lastName={lastName}
        info={info}
        tell={tell}
        say={say}
      />

      <SaveWarning say={say} />
      {layer && !FIRST_RUN.includes(layer) && <Toast text={message} />}
      {layer === null && (
        <UnitNotices
          updater={updater}
          onInstall={instrument.powered || snoozed ? null : install}
          onNotNow={snooze}
        />
      )}
      <HauntEffects haunt={instrument.haunt} />
    </>
  );
}
