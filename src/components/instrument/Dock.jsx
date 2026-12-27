import { clunk, CLUNK } from '../../audio/sounds.js';
import Button from '../ui/Button.jsx';

/** The main navigation, always visible at the bottom. */
export default function Dock({ tapeCount, onOpen }) {
  const items = [
    { layer: 'cases', icon: '▤', label: 'CASE FILES' },
    { layer: 'tapes', icon: '◎', label: `TAPES (${tapeCount})` },
    { layer: 'menu', icon: '☰', label: 'MENU' },
  ];
  const open = (layer) => {
    clunk(CLUNK.button);
    onOpen(layer);
  };
  return (
    <nav aria-label="Main sections" className="grid grid-cols-3 gap-2 shrink-0">
      {items.map(({ layer, icon, label }) => (
        <Button
          key={layer}
          look="brass"
          className="dock-button"
          data-help={layer}
          onClick={() => open(layer)}
        >
          <span aria-hidden="true" className="text-base">
            {icon}
          </span>
          {label}
        </Button>
      ))}
    </nav>
  );
}
