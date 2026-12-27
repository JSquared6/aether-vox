import { clunk, CLUNK } from '../../audio/sounds.js';
import { useSavedState } from '../../hooks/useData.js';
import { progressText, resume } from '../../hunt/engine.js';
import Button from '../ui/Button.jsx';

/**
 * The main navigation, always visible at the bottom. A badge shows how many tapes there are, or how far a
 * hunt is.
 *
 * @param {object} props
 * @param {number} props.tapeCount
 * @param {(layer: string) => void} props.onOpen
 */
export default function Dock({ tapeCount, onOpen }) {
  const huntAt = progressText(resume(useSavedState().hunt));
  /** @type {{ layer: string, icon: string, label: string, badge?: string | number | null }[]} */
  const items = [
    { layer: 'hunt', icon: '☽', label: 'HUNT', badge: huntAt },
    { layer: 'cases', icon: '▤', label: 'CASES' },
    { layer: 'tapes', icon: '◎', label: 'TAPES', badge: tapeCount },
    { layer: 'menu', icon: '☰', label: 'MENU' },
  ];
  /** @param {string} layer */
  const open = (layer) => {
    clunk(CLUNK.button);
    onOpen(layer);
  };
  return (
    <nav aria-label="Main sections" data-tour="dock" className="dock gap-2 shrink-0">
      {items.map(({ layer, icon, label, badge }) => (
        <Button
          key={layer}
          look="brass"
          className="dock-button"
          data-help={layer}
          aria-label={badge ? `${label} (${badge})` : undefined}
          onClick={() => open(layer)}
        >
          <span aria-hidden="true" className={`dock-icon ${badge ? 'beside-badge' : ''}`}>
            {icon}
          </span>
          {label}
          {badge ? <span className="dock-count">{badge}</span> : null}
        </Button>
      ))}
    </nav>
  );
}
