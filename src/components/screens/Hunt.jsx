import { useEffect, useRef, useState } from 'react';
import { ensureAudio } from '../../audio/context.js';
import { clunk, CLUNK, staticTick } from '../../audio/sounds.js';
import { ITEMS } from '../../content/hunt/encounters.js';
import { PLACES, ZONES } from '../../content/hunt/places.js';
import { BUZZ, haptic } from '../../device/haptic.js';
import { focusOpenDialog } from '../../hooks/useDialog.js';
import { useHunt } from '../../hooks/useHunt.js';
import { CLUES, encounterOf, letters, openChoices, placeOf, testOf } from '../../hunt/engine.js';
import { useArmed } from '../../hooks/useArmed.js';
import { scrollSheetToTop } from '../scroll.js';
import Button from '../ui/Button.jsx';
import FlashingSwitch from '../ui/FlashingSwitch.jsx';
import Sheet from '../ui/Sheet.jsx';
import Apparition from './hunt/Apparition.jsx';
import Collection from './hunt/Collection.jsx';
import EncounterTest from './hunt/EncounterTest.jsx';
import { Ending, FinalChoice, NamePuzzle, Suspense } from './hunt/Finale.jsx';
import LetterTiles from './hunt/LetterTiles.jsx';
import Riddle from './hunt/Riddle.jsx';

/** @import { Place } from '../../content/hunt/places.js' */
/** @import { SavedHunt } from '../../data/schema.js' */

/**
 * @typedef {object} HuntPartProps
 * What every part of The Hunt gets.
 * @property {SavedHunt} hunt
 * @property {(action: string, value?: any) => void} act plays a step, see ACTIONS in hunt/engine.js
 */

const SCARE_VOLUME = 0.3;

/**
 * The first page.
 *
 * @param {object} props
 * @param {string[]} props.endings
 * @param {() => void} props.onStart
 * @param {(() => void) | null} props.onReread opens the last ending again; null when there is none
 */
function Welcome({ endings, onStart, onReread }) {
  return (
    <>
      <p>
        Something has moved in and forgotten its name. Solve riddles, find the places in your home, and win
        its name letter by letter. <strong>Your choices change the story.</strong>
      </p>
      <p className="notice">
        <strong>House rules:</strong> stay indoors, keep a light on, walk, do not climb. Only look at the
        stove. The end can be loud and may flash. It is only a story: stop whenever you like.
      </p>
      <Button look="primary" onClick={onStart}>
        START THE HUNT
      </Button>
      <p className="text-sm">
        About 15 minutes, alone or together. You can stop at any time and carry on later.
      </p>
      <FlashingSwitch />
      <Collection endings={endings} />
      {onReread && <Button onClick={onReread}>READ THE LAST ENDING AGAIN</Button>}
    </>
  );
}

/**
 * Which of two signs to follow.
 *
 * @param {HuntPartProps} props
 */
function Fork({ hunt, act }) {
  return (
    <>
      <p>{hunt.clue === 0 ? 'It knows that you are here.' : 'It has moved.'} Which sign do you follow?</p>
      <div className="grid gap-2">
        {hunt.trails.map((id) => {
          const lines = ZONES[/** @type {Place} */ (PLACES.find((place) => place.id === id)).zone];
          return (
            <Button key={id} className="choice" onClick={() => act('follow', id)}>
              {lines[hunt.clue % lines.length]}
            </Button>
          );
        })}
      </div>
    </>
  );
}

/**
 * What came of the choice.
 *
 * @param {HuntPartProps} props
 */
function Aftermath({ hunt, act }) {
  const { result, gives } = encounterOf(hunt).choices[hunt.choice];
  return (
    <>
      <p>{result}</p>
      {gives && (
        <p className="notice">
          <strong>You have:</strong> {ITEMS[gives]}
        </p>
      )}
      <Button look="primary" onClick={() => act('onward')}>
        GO ON
      </Button>
    </>
  );
}

/**
 * What the player walked into: whether the letter was won, and who is there.
 *
 * @param {{ hunt: SavedHunt }} props
 */
function Meeting({ hunt }) {
  const lost = !hunt.won.includes(hunt.clue);
  return (
    <>
      <p role="status" className="text-amber-glow font-bold">
        {lost ? 'That letter is lost.' : `Yes! You win the letter ${letters(hunt)[hunt.clue]}.`}
      </p>
      <p>{lost ? 'But the ghost has noticed you.' : placeOf(hunt).arrival}</p>
      <Apparition near={hunt.clue >= CLUES / 2} />
      <p>{encounterOf(hunt).text}</p>
    </>
  );
}

/**
 * The encounter's task.
 *
 * @param {HuntPartProps} props
 */
function Task({ hunt, act }) {
  return (
    <div className="task flex flex-col gap-3">
      <Meeting hunt={hunt} />
      <EncounterTest test={testOf(hunt)} onDone={(passed) => act('test', passed)} />
    </div>
  );
}

/**
 * After a task the meeting has been read already: only its result is shown, so that the choices fit a small screen.
 *
 * @param {HuntPartProps} props
 */
function Choose({ hunt, act }) {
  return (
    <>
      {hunt.passed === null ? (
        <Meeting hunt={hunt} />
      ) : (
        <p role="status" className="text-amber-glow font-bold">
          {hunt.passed ? 'You did it. It seems impressed.' : 'You did not manage it. It is not pleased.'} What
          do you do?
        </p>
      )}
      <div className="grid gap-2">
        {openChoices(hunt).map((choice) => (
          <Button key={choice.text} className="choice" onClick={() => act('choose', choice)}>
            {choice.text}
          </Button>
        ))}
      </div>
    </>
  );
}

/**
 * How far the hunt is, and what the player carries.
 *
 * @param {{ hunt: SavedHunt }} props
 */
function Progress({ hunt }) {
  return (
    <>
      <LetterTiles letters={letters(hunt)} />
      {hunt.items.length > 0 && (
        <p className="text-xs text-paper/70 text-center">
          You carry: {hunt.items.map((item) => ITEMS[item].toLowerCase()).join(', ')}
        </p>
      )}
    </>
  );
}

/**
 * What to show in each phase of a hunt.
 *
 * @type {Record<string, React.ComponentType<any>>}
 */
const PARTS = {
  fork: Fork,
  riddle: Riddle,
  encounter: Task,
  choose: Choose,
  aftermath: Aftermath,
  name: NamePuzzle,
  finale: FinalChoice,
  ending: Ending,
};
/**
 * The drawer's title: how far the hunt is.
 *
 * @param {SavedHunt} hunt
 * @returns {string}
 */
const titleOf = (hunt) => (hunt.clue < CLUES ? `The Hunt · clue ${hunt.clue + 1} of ${CLUES}` : 'The Hunt');
const WITH_PROGRESS = ['fork', 'riddle', 'encounter', 'choose', 'aftermath'];

/**
 * The Hunt: a scavenger hunt round the house in which the player's choices steer the story. The rules are in
 * hunt/engine.js and the words in content/hunt/. The ending is shown after the haunting, so that nothing
 * flashes over text.
 *
 * @param {object} props
 * @param {() => void} props.onClose
 * @param {() => void} props.onHaunt starts the ten-second haunting for the finale
 * @param {() => void} props.onCalm ends it
 */
export default function Hunt({ onClose, onHaunt, onCalm }) {
  const { hunt, endings, start, act, updatePeak, stop, filed } = useHunt();
  const [atDoor, setAtDoor] = useState(!hunt || hunt.phase === 'ending'); // on the first page
  const [inSuspense, setInSuspense] = useState(false);
  const [armed, armStop] = useArmed(stop);
  const welcoming = atDoor || !hunt;
  const page = !welcoming ? `${hunt.phase} ${hunt.clue} ${hunt.place} ${inSuspense}` : 'welcome';
  const shown = useRef(page);

  useEffect(() => {
    if (shown.current === page) return;
    shown.current = page;
    focusOpenDialog(); // the button that was tapped is gone
    scrollSheetToTop();
  }, [page]);

  /**
   * Plays a step, with its sound and vibration.
   *
   * @param {string} action
   * @param {any} [value]
   */
  const step = (action, value) => {
    ensureAudio();
    clunk(CLUNK.key);
    const next = act(action, value);
    if (action === 'hint' || (next?.phase === 'riddle' && next.misses === 0)) return;
    staticTick(SCARE_VOLUME);
    haptic(BUZZ.toggle);
  };

  const startHunt = () => {
    start();
    setAtDoor(false);
  };

  if (welcoming)
    return (
      <Sheet title="The Hunt" onClose={onClose}>
        <Welcome endings={endings} onStart={startHunt} onReread={hunt && (() => setAtDoor(false))} />
      </Sheet>
    );
  const haunt = () => {
    onHaunt();
    setInSuspense(true);
  };
  const reveal = () => {
    onCalm();
    updatePeak();
    setInSuspense(false);
  };
  /** @type {React.ComponentType<any>} each takes the props it needs */
  const Part = inSuspense ? Suspense : PARTS[hunt.phase];
  return (
    <Sheet title={titleOf(hunt)} onClose={onClose}>
      {WITH_PROGRESS.includes(hunt.phase) && <Progress hunt={hunt} />}
      <div key={page} className="flex flex-col gap-3">
        <Part
          hunt={hunt}
          act={step}
          endings={endings}
          onHaunt={haunt}
          onReveal={reveal}
          onAgain={startHunt}
          onCollection={() => setAtDoor(true)}
          filed={filed}
          onClose={onClose}
        />
      </div>
      {hunt.phase !== 'ending' && (
        <Button look={armed ? 'danger' : 'plain'} className="self-center text-xs px-3 mt-4" onClick={armStop}>
          {armed ? 'TAP AGAIN: PROGRESS IS LOST' : 'END THIS HUNT'}
        </Button>
      )}
    </Sheet>
  );
}
