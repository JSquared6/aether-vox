import { useState } from 'react';
import { getPeak } from '../instrument/emf.js';
import * as data from '../data/index.js';
import { begin, endingKey, ghostOf, play, rank, resume } from '../hunt/engine.js';
import { ENDINGS } from '../content/hunt/endings.js';
import { useSavedState } from './useData.js';

/** Writes the finished hunt up as a case. Returns the case's id, or null when the Case Files are full. */
function fileCase(hunt) {
  const id = data.newId('case');
  const added = data.addCase({
    id,
    ts: Date.now(),
    peak: getPeak(),
    spirit: hunt.named ? ghostOf(hunt).name : 'Name unknown',
    notes: `THE HUNT: ${ENDINGS[hunt.ending].title}. ${hunt.won.length} of ${hunt.order.length} letters found. Rank: ${rank(hunt)}.`,
    by: data.getState().profile.name,
  });
  return added ? id : null;
}

/**
 * The hunt being played, saved after every step so that it can be put away at any time.
 * Returns { hunt, endings, start, act, stop, updatePeak, filed }: `hunt` is null when none is running, `endings` lists those
 * found, `filed` is 'yes' or 'full' once a hunt has ended (undefined for one that ended before), and
 * act(action, value) plays a step (see ACTIONS in hunt/engine.js) and returns the hunt after it. updatePeak() adds the
 * needle's peak in the finale to the case.
 */
export function useHunt() {
  const saved = useSavedState();
  const hunt = resume(saved.hunt);
  const [caseId, setCaseId] = useState(undefined); // of the hunt that just ended; null when it could not be filed

  const updatePeak = () => {
    const file = data.getState().cases.find(({ id }) => id === caseId);
    if (file) data.updateCase({ ...file, peak: getPeak() });
  };

  const act = (action, value) => {
    const now = resume(data.getState().hunt); // not `hunt`: a second tap may come before the screen is redrawn
    if (!now) return null;
    const next = play(now, action, value);
    if (next === now) return now;
    data.setHunt(next);
    if (next.phase === 'ending') {
      data.addEnding(endingKey(next));
      setCaseId(fileCase(next));
      data.askPersistOnce();
    }
    return next;
  };

  return {
    hunt,
    endings: saved.endings,
    start: () => data.setHunt(begin(Math.random, hunt)),
    act,
    updatePeak,
    filed: caseId === undefined ? undefined : caseId ? 'yes' : 'full',
    stop: () => data.setHunt(null),
  };
}
