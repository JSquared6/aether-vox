import { useEffect, useState } from 'react';
import { decodeTape } from '../../audio/evp.js';
import { PLAYBACK_MODES } from '../../content/playback.js';
import {
  canReadTapes,
  LIMITS,
  removeTape,
  TAPE_CATEGORIES,
  TAPE_GRADES,
  updateTape,
} from '../../data/index.js';
import { isBusy } from '../../device/busy.js';
import { BUZZ, haptic } from '../../device/haptic.js';
import { useArmed } from '../../hooks/useArmed.js';
import { focusOpenDialog } from '../../hooks/useDialog.js';
import { useOnLeave } from '../../hooks/useOnLeave.js';
import { useTapePlayer } from '../../hooks/useTapePlayer.js';
import { formatDate } from '../format.js';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Sheet from '../ui/Sheet.jsx';
import Tabs, { TabPanel } from '../ui/Tabs.jsx';
import TapeSpectrogram from './TapeSpectrogram.jsx';

/** @import { Tape } from '../../data/schema.js' */
/** @import { Say } from '../../hooks/useMessage.js' */

/**
 * One choice out of several.
 *
 * @param {object} props
 * @param {string} props.label
 * @param {string[]} props.options
 * @param {string} props.value
 * @param {(option: string) => string} props.labelOf turns an option into its button text
 * @param {(option: string) => void} props.onChoose
 */
function Choice({ label, options, value, labelOf, onChoose }) {
  /** @param {string} option */
  const choose = (option) => {
    haptic(BUZZ.tick);
    onChoose(option);
  };
  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1">
      <span className="dymo self-start">{label}</span>
      <div className="flex gap-1.5 flex-wrap">
        {options.map((option) => (
          <Button
            key={option}
            look={option === value ? 'primary' : 'plain'}
            aria-pressed={option === value}
            className="text-xs px-2"
            onClick={() => choose(option)}
          >
            {labelOf(option)}
          </Button>
        ))}
      </div>
    </div>
  );
}

/**
 * An open tape: picture, playback, name, category, grade and delete.
 *
 * @param {{ tape: Tape, say: Say }} props
 */
function TapeDetails({ tape, say }) {
  const [sound, setSound] = useState(/** @type {AudioBuffer | null} */ (null));
  const { playing, toggle } = useTapePlayer(say);
  const [title, setTitle] = useState(tape.title);
  const [armed, onDelete] = useArmed(async () => {
    try {
      await removeTape(tape.id);
      say('TAPE DELETED');
      focusOpenDialog();
    } catch {
      say('COULD NOT DELETE THE TAPE');
    }
  });

  /** @param {Parameters<typeof updateTape>[1]} patch */
  const change = (patch) => updateTape(tape.id, patch).catch(() => say('NOT SAVED · YOUR PHONE MAY BE FULL'));
  const saveTitle = () => {
    if (title.trim() !== tape.title) change({ title: title.trim() });
  };
  useOnLeave(saveTitle);

  useEffect(() => {
    decodeTape(tape).then(setSound, () => say('THIS TAPE CANNOT BE READ'));
    // Decode once per tape: renaming or sorting it does not change the sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tape.id]);

  return (
    <>
      <TapeSpectrogram buffer={sound} />
      <div className="grid grid-cols-4 gap-1.5">
        {PLAYBACK_MODES.map(({ id, label }) => (
          <Button
            key={id}
            look={playing === id ? 'primary' : 'plain'}
            className="text-xs"
            aria-pressed={playing === id}
            aria-label={`Play ${label}`}
            disabled={!sound}
            onClick={() => toggle(tape, id)}
          >
            {playing === id ? '■' : '▶'} {label}
          </Button>
        ))}
      </div>
      <Field
        label="Name"
        value={title}
        maxLength={LIMITS.titleChars}
        placeholder="Untitled tape"
        onChange={(event) => setTitle(event.target.value)}
        onBlur={saveTitle}
      />
      <Choice
        label="Category"
        options={TAPE_CATEGORIES}
        value={tape.category}
        labelOf={(category) => category.toUpperCase()}
        onChoose={(category) => change({ category })}
      />
      <Choice
        label="How clear is it? (EVP class)"
        options={TAPE_GRADES}
        value={tape.grade}
        labelOf={(grade) => grade || 'NONE'}
        onChoose={(grade) => change({ grade })}
      />
      <p className="text-sm text-paper/70">A = clear voice, B = fairly clear, C = faint and uncertain.</p>
      <Button look={armed ? 'danger' : 'plain'} className="self-end text-xs px-3" onClick={onDelete}>
        {armed ? 'TAP AGAIN TO DELETE' : 'DELETE TAPE'}
      </Button>
    </>
  );
}

/**
 * One tape in the list. Tapping it opens the details.
 *
 * @param {{ tape: Tape, open: boolean, onToggle: () => void, say: Say }} props
 */
function TapeCard({ tape, open, onToggle, say }) {
  return (
    <article className="panel p-3 flex flex-col gap-2">
      <button
        type="button"
        className="flex justify-between items-center gap-2 text-left min-h-[48px]"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="min-w-0 flex flex-col gap-1">
          <span className="text-sm font-bold break-words">{tape.title || 'Untitled tape'}</span>
          <span className="flex flex-wrap items-center gap-1 text-xs text-paper/70">
            {formatDate(tape.ts)}
            <span className="paper-label">{tape.category}</span>
            {tape.grade && <span className="paper-label">CLASS {tape.grade}</span>}
          </span>
        </span>
        <span aria-hidden="true">{open ? '▴' : '▾'}</span>
      </button>
      {open && <TapeDetails tape={tape} say={say} />}
    </article>
  );
}

/** Why the list is empty. */
function NoTapes() {
  const [readable, setReadable] = useState(true);
  useEffect(() => {
    canReadTapes().then(setReadable);
  }, []);
  if (!readable)
    return (
      <p className="notice">Your tapes could not be opened. Close the app completely, then open it again.</p>
    );
  return (
    <p className="text-sm text-paper/70">
      {isBusy()
        ? 'Recording… your tape will appear here in a moment.'
        : 'No tapes yet. Press REC on the unit and stay quiet.'}
    </p>
  );
}

/**
 * Every recording: play, name, sort into categories, grade and delete.
 *
 * @param {{ tapes: Tape[], onClose: () => void, say: Say }} props
 */
export default function TapeLibrary({ tapes, onClose, say }) {
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(/** @type {string | null} */ (null));
  /** @param {string} category */
  const inCategory = (category) => tapes.filter((tape) => category === 'all' || tape.category === category);
  const tabs = ['all', ...TAPE_CATEGORIES]
    .filter((category) => category === 'all' || category === filter || inCategory(category).length > 0)
    .map((category) => ({ id: category, label: `${category.toUpperCase()} ${inCategory(category).length}` }));
  // An open tape stays in view even when it has just been sorted into another category.
  const shown = tapes.filter((tape) => tape.id === openId || inCategory(filter).includes(tape));
  /** @param {string} category */
  const selectTab = (category) => {
    setOpenId(null);
    setFilter(category);
  };
  return (
    <Sheet title="Tapes" tall={tapes.length > 0} onClose={onClose}>
      {tapes.length === 0 && <NoTapes />}
      {tapes.length > 0 && <Tabs name="tapes" tabs={tabs} active={filter} onSelect={selectTab} />}
      <TabPanel name="tapes">
        {tapes.length > 0 && shown.length === 0 && (
          <p className="text-sm text-paper/70">Nothing left in this category.</p>
        )}
        {shown.map((tape) => (
          <TapeCard
            key={tape.id}
            tape={tape}
            open={openId === tape.id}
            onToggle={() => setOpenId(openId === tape.id ? null : tape.id)}
            say={say}
          />
        ))}
      </TabPanel>
    </Sheet>
  );
}
