import { useCallback, useEffect, useState } from 'react';
import { setMuted } from './audio/context.js';
import { clunk } from './audio/sounds.js';
import * as spiritBox from './audio/spiritBox.js';
import Dock from './components/instrument/Dock.jsx';
import { Knob, Toggle } from './components/instrument/Controls.jsx';
import Header from './components/instrument/Header.jsx';
import Meter from './components/instrument/Meter.jsx';
import TapeDeck from './components/instrument/TapeDeck.jsx';
import { HelpCard, SaveWarning, Toast, UnitNotices } from './components/notices/Notices.jsx';
import CaseFiles from './components/screens/CaseFiles.jsx';
import InstallSheet from './components/screens/InstallGuide.jsx';
import Landing from './components/screens/Landing.jsx';
import Menu from './components/screens/Menu.jsx';
import SeanceScript from './components/screens/SeanceScript.jsx';
import TapeLibrary from './components/screens/TapeLibrary.jsx';
import Tour from './components/screens/Tour.jsx';
import WhatsNew from './components/screens/WhatsNew.jsx';
import { entriesSince } from './content/changelog.js';
import { TOUR_STEPS } from './content/tour.js';
import * as data from './data/index.js';
import { awakeOff, awakeOn } from './device/awake.js';
import { BUZZ, haptic, setHapticsEnabled } from './device/haptic.js';
import { isInstalled, prefersReducedMotion } from './device/platform.js';
import { useAppUpdate } from './hooks/useAppUpdate.js';
import { useSavedState, useTapes } from './hooks/useData.js';
import { useInstall } from './hooks/useInstall.js';
import { useInstrument } from './hooks/useInstrument.js';
import { useLayer } from './hooks/useLayer.js';
import { useMessage } from './hooks/useMessage.js';
import * as director from './instrument/director.js';
import { getPeak } from './instrument/emf.js';

const EVERY_VERSION = ''; // entriesSince('') lists all releases

/** The screen to show at launch, or null to go straight to the unit. */
function launchScreen({ settings, lastSeenVersion }) {
  if (!settings.landingSeen && !isInstalled()) return 'landing';
  if (!settings.tourDone) return 'tour';
  return lastSeenVersion && entriesSince(lastSeenVersion).length > 0 ? 'whatsnew' : null;
}

/** Red edges and flashes over everything, drawers included. */
function HauntEffects({ haunt }) {
  return (
    <>
      {haunt.stage === director.STAGE.manifestation && <div className="red-vignette" />}
      <div className={`flash-overlay ${haunt.flash ? 'on' : ''}`} />
    </>
  );
}

const idleText = (name) => (name ? `STANDING BY · ${name.toUpperCase()}` : 'STANDING BY');

/** Hands each saved setting to the module it controls. */
function useAppliedSettings(settings, powered) {
  useEffect(() => setMuted(!settings.sound), [settings.sound]);
  useEffect(() => setHapticsEnabled(settings.haptics), [settings.haptics]);
  useEffect(
    () => director.setFlashingAllowed(settings.flashing && !prefersReducedMotion()),
    [settings.flashing],
  );
  useEffect(() => {
    if (!powered || !settings.keepAwake) return undefined;
    awakeOn('power');
    return () => awakeOff('power');
  }, [powered, settings.keepAwake]);
}

export default function App() {
  const { settings, profile } = useSavedState();
  const tapes = useTapes();
  const { layer, open, start, close, closeAll } = useLayer();
  const [message, say] = useMessage();
  const { powered, spiritOn, live, haunt, ...unit } = useInstrument(say);
  const { install, snoozed } = useInstall();
  const [lastSpirit, setLastSpirit] = useState('');
  const [helpTopic, setHelpTopic] = useState(null);
  const [updatedFrom, setUpdatedFrom] = useState(EVERY_VERSION);
  const [tourSteps, setTourSteps] = useState(TOUR_STEPS);

  const onOfflineReady = useCallback(() => say('READY TO WORK OFFLINE'), [say]);
  const updater = useAppUpdate({ onOfflineReady });
  useAppliedSettings(settings, powered);

  // Launch: load saved data, then decide which screen comes first.
  useEffect(() => {
    data.startSync();
    spiritBox.connect({
      nextLine: data.takeSeanceLine,
      onSpoken: (text, isName) => {
        say(text.toUpperCase());
        if (isName) setLastSpirit(text);
      },
    });
    data.load().then((saved) => {
      setUpdatedFrom(saved.lastSeenVersion);
      start(launchScreen(saved));
      if (saved.lastSeenVersion !== data.APP_VERSION) data.setLastSeenVersion(data.APP_VERSION);
      if (data.backupDue()) say('TIME FOR A BACKUP · OPEN CASE FILES');
    });
  }, [say, start]);

  const openSeance = () => {
    clunk();
    haptic(BUZZ.secret);
    open('seance');
  };

  /** Opens a screen from the menu, with its full content rather than what is left from launch. */
  const openFromMenu = (name) => {
    setHelpTopic(null);
    setUpdatedFrom(EVERY_VERSION);
    setTourSteps(TOUR_STEPS);
    open(name);
  };

  const enterUnit = () => {
    data.setSetting('landingSeen', true);
    if (settings.tourDone) close();
    else open('tour');
  };

  /** In help mode a tap explains a control instead of using it. */
  const explainInstead = (event) => {
    if (layer !== 'help') return;
    event.preventDefault();
    event.stopPropagation();
    const topic = event.target.closest('[data-help]')?.dataset.help;
    if (topic) setHelpTopic(topic);
  };

  const showNewControls = (steps) => {
    setTourSteps(steps);
    open('tour');
  };

  /** One entry per layer name used with open(). */
  const screens = {
    cases: () => <CaseFiles onClose={close} peakMg={getPeak()} spirit={lastSpirit} say={say} />,
    tapes: () => <TapeLibrary tapes={tapes} onClose={close} say={say} />,
    menu: () => <Menu onClose={close} onOpen={openFromMenu} say={say} />,
    seance: () => <SeanceScript onClose={close} say={say} />,
    whatsnew: () => (
      <WhatsNew releases={entriesSince(updatedFrom)} onClose={close} onShowMe={showNewControls} />
    ),
    tour: () => <Tour steps={tourSteps} onClose={closeAll} />,
    landing: () => <Landing onEnter={enterUnit} onInstall={install} />,
    install: () => <InstallSheet onClose={close} onInstall={install} />,
    help: () => <HelpCard topic={helpTopic} onDone={closeAll} />,
  };

  const helping = layer === 'help';
  const manifesting = haunt.stage === director.STAGE.manifestation;
  return (
    <>
      <div className="unit walnut" inert={layer !== null && !helping} onClickCapture={explainInstead}>
        <div className={`unit-body leather ${manifesting ? 'shaking' : ''}`}>
          <div className="unit-scroll">
            <Header onPlateHeld={openSeance} onScrewTapped={unit.toggleHaunting} />
            <Meter live={live} haunted={manifesting} />
            <section aria-label="Controls" className="panel p-2 grid grid-cols-4 items-end shrink-0">
              <Toggle label="POWER" help="power" on={powered} onChange={unit.togglePower} />
              <Knob label="ZERO CAL" help="zero" onTurn={unit.calibrate} />
              <Toggle
                label="SPIRIT BOX"
                help="spirit"
                lamp="red"
                on={spiritOn}
                onChange={unit.toggleSpirit}
              />
              <Toggle
                label="SOUND"
                help="sound"
                on={settings.sound}
                onChange={(on) => data.setSetting('sound', on)}
              />
            </section>
            <TapeDeck tapes={tapes} live={live} say={say} />
          </div>
          <div role="status" className="status-line dymo">
            {message ?? idleText(profile.name)}
          </div>
          <Dock tapeCount={tapes.length} onOpen={open} />
        </div>
      </div>

      {layer && screens[layer]()}

      <SaveWarning say={say} />
      {layer && <Toast text={message} />}
      {layer === null && <UnitNotices updater={updater} onInstall={powered || snoozed ? null : install} />}
      <HauntEffects haunt={haunt} />
    </>
  );
}
