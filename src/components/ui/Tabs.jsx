import { clunk, CLUNK } from '../../audio/sounds.js';
import Button from './Button.jsx';

/** @type {Record<string, number>} */
const ARROW_STEPS = { ArrowRight: 1, ArrowLeft: -1 };

/**
 * A row of tabs that scrolls sideways when it does not fit. The arrow keys move between tabs.
 *
 * @param {object} props
 * @param {string} props.name links the row to its TabPanel with the same name
 * @param {{ id: string, label: string }[]} props.tabs
 * @param {string} props.active the id of the chosen tab
 * @param {(id: string) => void} props.onSelect
 */
export default function Tabs({ name, tabs, active, onSelect }) {
  /** @param {string} id */
  const select = (id) => {
    clunk(CLUNK.light);
    onSelect(id);
  };
  /** @param {React.KeyboardEvent<HTMLElement>} event */
  const onKeyDown = (event) => {
    const step = ARROW_STEPS[event.key];
    if (!step) return;
    const next = (tabs.findIndex(({ id }) => id === active) + step + tabs.length) % tabs.length;
    select(tabs[next].id);
    /** @type {HTMLElement} */ (event.currentTarget.children[next]).focus();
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

/**
 * What the chosen tab shows.
 *
 * @param {{ name: string, children: React.ReactNode }} props
 */
export function TabPanel({ name, children }) {
  return (
    <div role="tabpanel" id={`${name}-panel`} className="flex flex-col gap-3">
      {children}
    </div>
  );
}
