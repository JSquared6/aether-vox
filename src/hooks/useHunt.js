import { useState } from 'react';
import { getPeak } from '../instrument/emf.js';
import * as data from '../data/index.js';
import { begin, endingKey, ghostOf, play, rank, resume } from '../hunt/engine.js';
import { ENDINGS } from '../content/hunt/endings.js';
import { useSavedState } from './useData.js';

/** @import { SavedHunt } from '../data/schema.js' */

/**
 * @typedef {object} HuntGame
 * The hunt being played, and what can be done with it.
 * @property {SavedHunt | null} hunt null when none is running
 * @property {string[]} endings those found so far
 * @property {'yes' | 'full' | undefined} filed what became of the write-up once a hunt has ended; undefined for one
 *   that
 *   ended before this screen was opened
 * @property {() => void} start begins a new hunt
 * @property {(action: string, value?: any) => SavedHunt | null} act plays a step (see ACTIONS in hunt/engine.js) and
 *   returns the hunt after it
 * @property {() => void} updatePeak adds the needle's peak in the finale to the case
 * @property {() => void} stop throws the hunt away
 */

/**
 * Writes the finished hunt up as a case.
 *
 * @param {SavedHunt} hunt
 * @returns {string | null} the case's id, or null when the Case Files are full
 */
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
 *
 * @returns {HuntGame}
 */
export function useHunt() {
  const saved = useSavedState();
  const hunt = resume(saved.hunt);
  const [caseId, setCaseId] = useState(/** @type {string | null | undefined} */ (undefined)); // of the hunt that just ended; null when it could not be filed

  /** Adds the needle's peak in the finale to the case. */
  const updatePeak = () => {
    const file = data.getState().cases.find(({ id }) => id === caseId);
    if (file) data.updateCase({ ...file, peak: getPeak() });
  };

  /**
   * Plays a step.
   *
   * @param {string} action
   * @param {any} [value]
   */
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
