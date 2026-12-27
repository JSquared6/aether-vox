import { CLUES } from '../../../hunt/engine.js';

/**
 * Six brass tiles for the letters won.
 *
 * @param {{ letters: (string | null)[] }} props may be shorter than six; null marks a letter that was lost
 */
export default function LetterTiles({ letters }) {
  const won = letters.filter(Boolean);
  const label = won.length > 0 ? `Letters found: ${won.join(', ')}` : 'No letters found yet';
  return (
    <div role="img" aria-label={label} className="flex justify-center gap-2">
      {Array.from({ length: CLUES }, (_, i) => (
        <span key={i} className={`letter-tile ${letters[i] ? 'brass stamped' : ''}`}>
          {letters[i] ?? (i < letters.length ? '✕' : '')}
        </span>
      ))}
    </div>
  );
}
