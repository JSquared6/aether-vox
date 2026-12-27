import { clunk, CLUNK } from '../../audio/sounds.js';
import Button from './Button.jsx';

const ARROW_STEPS = { ArrowRight: 1, ArrowLeft: -1 };

/**
 * A row of tabs that scrolls sideways when it does not fit. `tabs` is [{ id, label }].
 * `name` links the row to its <TabPanel name="...">. The arrow keys move between tabs.
 */
export default function Tabs({ name, tabs, active, onSelect }) {
  const select = (id) => {
    clunk(CLUNK.light);
    onSelect(id);
  };
  const onKeyDown = (event) => {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    const next = (tabs.findIndex(({ id }) => id === active) + step + tabs.length) % tabs.length;
    select(tabs[next].id);
    event.currentTarget.children[next].focus();
  };
  return (
    <div role="tablist" className="flex gap-2 overflow-x-auto shrink-0 p-1 -mx-1" onKeyDown={onKeyDown}>
      {tabs.map(({ id, label }) => (
        <Button
          key={id}
          role="tab"
          aria-selected={active === id}
          aria-controls={`${name}-panel`}
          tabIndex={active === id ? 0 : -1}
          look={active === id ? 'primary' : 'plain'}
          className="flex-auto shrink-0 whitespace-nowrap text-xs px-2"
          onClick={() => select(id)}
        >
          {label}
        </Button>
      ))}
    </div>
  );
}

/** What the chosen tab shows. */
export function TabPanel({ name, children }) {
  return (
    <div role="tabpanel" id={`${name}-panel`} className="flex flex-col gap-3">
      {children}
    </div>
  );
}
