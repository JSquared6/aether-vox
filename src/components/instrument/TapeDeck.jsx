import { clunk, CLUNK } from '../../audio/sounds.js';
import { PLAYBACK_MODES } from '../../content/playback.js';
import { BUZZ, haptic } from '../../device/haptic.js';
import { useTapeDeck } from '../../hooks/useTapeDeck.js';
import Button from '../ui/Button.jsx';
import LiveWaterfall from './LiveWaterfall.jsx';
import Reels from './Reels.jsx';

const RECENT_TAPES = 3;
const RECORD_LABEL = { waiting: 'Cancel recording', recording: 'Stop recording' };

/** What the record key says: ready, waiting for the microphone, or counting down. */
function recordKeyText({ activity, secondsLeft }) {
  if (activity === 'recording') return `■ 0:${String(secondsLeft).padStart(2, '0')}`;
  return activity === 'waiting' ? '✕ WAIT' : '● REC';
}

function RecentTapes({ tapes, chosen, busy, onChoose }) {
  if (tapes.length === 0)
    return (
      <p className="text-xs text-paper/70 min-h-[48px] flex items-center">
        {busy ? 'Listening for something strange…' : 'No tapes yet. Press REC and stay quiet.'}
      </p>
    );
  return (
    <div role="group" aria-label="Newest tapes" className="flex gap-1.5">
      {tapes.slice(0, RECENT_TAPES).map((tape) => (
        <button
          key={tape.id}
          type="button"
          aria-pressed={tape === chosen}
          className="tape-chip"
          data-help="tapes"
          onClick={() => onChoose(tape.id)}
        >
          <span className="paper-label truncate">{tape.title || 'Untitled tape'}</span>
        </button>
      ))}
    </div>
  );
}

/** The reel-to-reel recorder. `live` keeps the waterfall running while the unit is on. */
export default function TapeDeck({ tapes, live, say, onProblem }) {
  const deck = useTapeDeck({ tapes, say, onProblem });
  const recording = deck.activity === 'recording' || deck.activity === 'waiting';
  const playing = deck.activity === 'playing';
  const turning = deck.activity === 'recording' || playing;

  const chooseMode = (id) => {
    clunk(CLUNK.key);
    haptic(BUZZ.tick);
    deck.setMode(id);
  };

  return (
    <section aria-label="Tape recorder" className="panel p-2 flex flex-col gap-2 shrink-0">
      <div className="flex items-center gap-2">
        <Reels motion={turning ? `run ${playing ? deck.mode : ''}` : ''} progress={deck.progress} />
        <LiveWaterfall getNode={deck.waterfallSource} active={live || turning} />
      </div>
      <div className="deck-keys">
        <Button
          look={recording ? 'danger' : 'plain'}
          className="deck-key"
          aria-label={RECORD_LABEL[deck.activity] ?? 'Record'}
          data-help="record"
          onClick={deck.record}
        >
          {recordKeyText(deck)}
        </Button>
        <Button
          className="deck-key"
          aria-label={playing ? 'Stop playing' : 'Play'}
          disabled={recording}
          data-help="play"
          onClick={deck.play}
        >
          {playing ? '■' : '▶'}
        </Button>
        {PLAYBACK_MODES.map(({ id, label, help }) => (
          <Button
            key={id}
            look={deck.mode === id ? 'primary' : 'plain'}
            className="deck-key"
            aria-label={`Mode ${label}: ${help}`}
            aria-pressed={deck.mode === id}
            data-help="play"
            onClick={() => chooseMode(id)}
          >
            {label}
          </Button>
        ))}
      </div>
      <RecentTapes busy={recording} tapes={tapes} chosen={deck.chosen} onChoose={deck.choose} />
    </section>
  );
}
