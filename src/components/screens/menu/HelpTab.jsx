import { GUIDE, SECRET_HINT } from '../../../content/guide.js';
import Button from '../../ui/Button.jsx';

/**
 * Ways to learn the app, and the field guide.
 *
 * @param {{ onOpen: (layer: string) => void }} props
 */
export default function HelpTab({ onOpen }) {
  return (
    <>
      <Button look="primary" onClick={() => onOpen('help')}>
        TAP A CONTROL TO LEARN IT
      </Button>
      <div className="grid grid-cols-3 gap-2">
        <Button className="text-xs" onClick={() => onOpen('tour')}>
          WALK-THROUGH
        </Button>
        <Button className="text-xs" onClick={() => onOpen('install')}>
          HOW TO INSTALL
        </Button>
        <Button className="text-xs" onClick={() => onOpen('whatsnew')}>
          WHAT&apos;S NEW
        </Button>
      </div>
      <dl className="flex flex-col gap-3">
        {Object.values(GUIDE).map(({ title, text }) => (
          <div key={title}>
            <dt className="paper-label title inline-block">{title}</dt>
            <dd className="text-sm mt-1">{text}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm italic">{SECRET_HINT}</p>
    </>
  );
}
