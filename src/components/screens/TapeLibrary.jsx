import { useEffect, useState } from 'react';
import { decodeTape, playClip, stopPlayback } from '../../audio/evp.js';
import { isMuted } from '../../audio/sounds.js';
import { PLAYBACK_MODES } from '../../content/playback.js';
import { LIMITS, removeTape, TAPE_CATEGORIES, TAPE_GRADES, updateTape } from '../../data/index.js';
import { BUZZ, haptic } from '../../device/haptic.js';
import { useArmed } from '../../hooks/useArmed.js';
import { useOnLeave } from '../../hooks/useOnLeave.js';
import { formatDate } from '../format.js';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import Sheet from '../ui/Sheet.jsx';
import Tabs from '../ui/Tabs.jsx';
import TapeSpectrogram from './TapeSpectrogram.jsx';

/** One choice out of several. `options` is a list of values; `labelOf` turns one into its button text. */
function Choice({ label, options, value, labelOf, onChoose }) {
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

function TapeDetails({ tape, say }) {
  const [sound, setSound] = useState(null);
  const [playing, setPlaying] = useState(null); // id of the mode being played
  const [title, setTitle] = useState(tape.title);
  const [armed, onDelete] = useArmed(() => removeTape(tape.id).catch(() => say('COULD NOT DELETE THE TAPE')));

  const change = (patch) => updateTape(tape.id, patch).catch(() => say('NOT SAVED · YOUR PHONE MAY BE FULL'));
  const saveTitle = () => {
    if (title.trim() !== tape.title) change({ title: title.trim() });
  };
  useOnLeave(saveTitle);

  useEffect(() => {
    decodeTape(tape).then(setSound, () => say('THIS TAPE CANNOT BE READ'));
    return stopPlayback;
    // Decode once per tape: renaming or sorting it does not change the sound.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tape.id]);

  const toggle = (mode) => {
    if (playing === mode) {
      stopPlayback();
      return;
    }
    if (isMuted()) {
      say('SOUND IS OFF · FLIP THE SOUND SWITCH');
      return;
    }
    const seconds = playClip(sound, mode, () => setPlaying(null));
    if (seconds > 0) setPlaying(mode);
    else say('SOUND IS BLOCKED · TAP AGAIN');
  };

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
            onClick={() => toggle(id)}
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
      <p className="text-xs text-paper/70">A = clear voice, B = fairly clear, C = faint and uncertain.</p>
      <Button className="self-end text-xs px-3" onClick={onDelete}>
        {armed ? 'TAP AGAIN TO DELETE' : 'DELETE TAPE'}
      </Button>
    </>
  );
}

function TapeCard({ tape, open, onToggle, say }) {
  return (
    <article className="panel p-3 flex flex-col gap-2">
      <button
        type="button"
        className="flex justify-between items-center gap-2 text-left min-h-[48px]"
        aria-expanded={open}
        onClick={onToggle}
      >
        <span className="min-w-0">
          <span className="block text-sm font-bold truncate">{tape.title || 'Untitled tape'}</span>
          <span className="block text-xs text-paper/70">{formatDate(tape.ts)}</span>
        </span>
        <span className="flex gap-1 shrink-0">
          <span className="paper-label">{tape.category}</span>
          {tape.grade && <span className="paper-label">CLASS {tape.grade}</span>}
          <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </span>
      </button>
      {open && <TapeDetails tape={tape} say={say} />}
    </article>
  );
}

/** Every recording: play, name, sort into categories, grade and delete. */
export default function TapeLibrary({ tapes, onClose, say }) {
  const [filter, setFilter] = useState('all');
  const [openId, setOpenId] = useState(null);
  const inCategory = (category) => tapes.filter((tape) => category === 'all' || tape.category === category);
  const tabs = ['all', ...TAPE_CATEGORIES]
    .filter((category) => category === 'all' || inCategory(category).length > 0)
    .map((category) => ({ id: category, label: `${category.toUpperCase()} ${inCategory(category).length}` }));
  const shown = inCategory(filter);
  return (
    <Sheet title="Tapes" onClose={onClose}>
      {tapes.length === 0 && (
        <p className="text-sm text-paper/70">No tapes yet. Press REC on the unit and stay quiet.</p>
      )}
      {tapes.length > 0 && <Tabs tabs={tabs} active={filter} onSelect={setFilter} />}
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
    </Sheet>
  );
}
