import { useState } from 'react';
import { entriesSince } from '../content/changelog.js';
import { TOUR_STEPS } from '../content/tour.js';
import { setSetting } from '../data/index.js';
import { useSavedState } from '../hooks/useData.js';
import { getPeak } from '../instrument/emf.js';
import { HelpCard, RecordingProblem } from './notices/Notices.jsx';
import CaseFiles from './screens/CaseFiles.jsx';
import Hunt from './screens/Hunt.jsx';
import InstallSheet from './screens/InstallGuide.jsx';
import Landing from './screens/Landing.jsx';
import Menu from './screens/Menu.jsx';
import SeanceScript from './screens/SeanceScript.jsx';
import TapeLibrary from './screens/TapeLibrary.jsx';
import Tour from './screens/Tour.jsx';
import WhatsNew from './screens/WhatsNew.jsx';

const EVERY_VERSION = ''; // entriesSince('') lists all releases

/**
 * The screen that is open over the unit, if any. To add one, add a line to `screens`: its name is what open() takes.
 *  - `nav` comes from useLayer(), `instrument` from useInstrument(), `install` from useInstall()
 *  - `lastName` is the last name the Spirit Box said
 *  - `info` is what the screens must know from outside: { updatedFrom, helpTopic, recorderProblem }; tell() changes it
 */
export default function Screens({ nav, install, instrument, tapes, lastName, info, tell, say }) {
  const { layer, step, open, nextStep, back, close, closeAll } = nav;
  const { settings } = useSavedState();
  const [tourSteps, setTourSteps] = useState(TOUR_STEPS);

  /** Opens a screen from the menu, with its full content rather than what is left from launch. */
  const openFromMenu = (name) => {
    tell({ helpTopic: null, updatedFrom: EVERY_VERSION });
    setTourSteps(TOUR_STEPS);
    open(name);
  };
  const enterUnit = () => {
    setSetting('landingSeen', true);
    if (settings.tourDone) close();
    else open('tour');
  };
  const showNewControls = (steps) => {
    setTourSteps(steps);
    open('tour');
  };

  const screens = {
    cases: () => (
      <CaseFiles
        tapes={tapes}
        peakMg={getPeak()}
        spirit={lastName}
        editPage={step > 0}
        onEdit={nextStep}
        onEditDone={back}
        onClose={close}
        say={say}
      />
    ),
    hunt: () => <Hunt onClose={close} onHaunt={instrument.startHaunting} onCalm={instrument.stopHaunting} />,
    tapes: () => <TapeLibrary tapes={tapes} onClose={close} say={say} />,
    menu: () => <Menu onClose={close} onOpen={openFromMenu} say={say} />,
    seance: () => <SeanceScript onClose={close} say={say} />,
    whatsnew: () => (
      <WhatsNew releases={entriesSince(info.updatedFrom)} onClose={close} onShowMe={showNewControls} />
    ),
    tour: () => (
      <Tour
        steps={tourSteps}
        index={step}
        onNext={nextStep}
        onBack={back}
        onSkip={settings.tourDone ? close : () => closeAll()}
        powered={instrument.powered}
        onPower={() => instrument.togglePower(true)}
        onFinish={() => closeAll()}
        onHunt={() => closeAll('hunt')}
      />
    ),
    landing: () => <Landing onEnter={enterUnit} onInstall={install} />,
    install: () => <InstallSheet onClose={close} onInstall={install} />,
    recorder: () => <RecordingProblem text={info.recorderProblem} onDone={close} />,
    help: () => <HelpCard topic={info.helpTopic} onDone={() => closeAll()} />,
  };
  return layer && screens[layer]();
}
