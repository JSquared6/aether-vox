import { collection, ENDINGS_TO_FIND } from '../../../hunt/engine.js';

/**
 * Which ghosts and endings the player has found. The rest stay a mystery.
 *
 * @param {{ endings: string[] }} props
 */
export default function Collection({ endings }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="dymo self-start">
        Endings found: {endings.length} of {ENDINGS_TO_FIND}
      </h3>
      <ul className="grid gap-1 text-sm">
        {collection(endings).map(({ ghost, titles }) => (
          <li key={ghost.id} className="panel p-2">
            <b>{titles.length > 0 ? ghost.name : '???'}</b>{' '}
            <span className="text-paper/70">
              {titles.length > 0 ? titles.join(', ') : 'Nobody you have met yet'}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
