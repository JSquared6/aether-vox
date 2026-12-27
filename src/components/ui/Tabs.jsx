import { clunk, CLUNK } from '../../audio/sounds.js';
import Button from './Button.jsx';

/** A row of tabs. `tabs` is [{ id, label }]. The row scrolls sideways when it does not fit. */
export default function Tabs({ tabs, active, onSelect }) {
  const select = (id) => {
    clunk(CLUNK.light);
    onSelect(id);
  };
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto shrink-0 pb-1">
      {tabs.map(({ id, label }) => (
        <Button
          key={id}
          role="tab"
          aria-selected={active === id}
          look={active === id ? 'primary' : 'plain'}
          className="flex-1 shrink-0 text-xs px-2"
          onClick={() => select(id)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}
