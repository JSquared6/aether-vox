import { useLayoutEffect, useRef, useState } from 'react';
import { clunk, CLUNK } from '../../audio/sounds.js';
import { getState, LIMITS, setName, setSetting } from '../../data/index.js';
import { useSavedState } from '../../hooks/useData.js';
import { useDialog } from '../../hooks/useDialog.js';
import { useOnLeave } from '../../hooks/useOnLeave.js';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import SettingSwitch from '../ui/SettingSwitch.jsx';

const HIGHLIGHT_MARGIN = 6;
const CARD_GAP = 12;
const CARD_MIN_HEIGHT = 220;

/** Where the highlighted control is on screen, or null for a step without one. */
function useTarget(selector) {
  const [box, setBox] = useState(null);
  useLayoutEffect(() => {
    const measure = () => {
      const target = selector && document.querySelector(selector);
      if (!target) {
        setBox(null);
        return;
      }
      target.scrollIntoView({ block: 'nearest' });
      setBox(target.getBoundingClientRect());
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [selector]);
  return box;
}

/**
 * Puts the card above or below the control, whichever has more room. When neither has enough (a phone held
 * sideways) it goes beside the control. The card scrolls inside if it is still too tall.
 */
function cardPosition(box) {
  if (!box) return { top: '20%', maxHeight: '75%' };
  const above = box.top - CARD_GAP;
  const below = window.innerHeight - box.bottom - CARD_GAP;
  if (Math.max(above, below) < CARD_MIN_HEIGHT) {
    const controlOnLeft = box.left + box.width / 2 < window.innerWidth / 2;
    const side = controlOnLeft ? { left: '50%' } : { right: '50%' };
    return { ...side, top: CARD_GAP, maxHeight: window.innerHeight - 2 * CARD_GAP };
  }
  if (below >= above) return { top: box.bottom + CARD_GAP, maxHeight: below - CARD_GAP };
  return { bottom: window.innerHeight - box.top + CARD_GAP, maxHeight: above - CARD_GAP };
}

function Highlight({ box }) {
  if (!box) return <div className="tour-dim" />;
  const size = { width: box.width + 2 * HIGHLIGHT_MARGIN, height: box.height + 2 * HIGHLIGHT_MARGIN };
  return (
    <div
      className="tour-highlight"
      style={{ left: box.left - HIGHLIGHT_MARGIN, top: box.top - HIGHLIGHT_MARGIN, ...size }}
    />
  );
}

/** Walks through the controls one at a time. `steps` is described in content/tour.js. */
export default function Tour({ steps, onClose }) {
  const [index, setIndex] = useState(0);
  const [name, setNameText] = useState(getState().profile.name);
  const step = steps[index];
  const box = useTarget(step.sel);
  const { settings } = useSavedState();
  const card = useRef(null);
  useDialog(card, onClose);
  useOnLeave(() => {
    // However people leave, keep the name, do not start over next time, and show the unit from the top.
    setName(name);
    setSetting('tourDone', true);
    document.querySelector('.unit-scroll').scrollTo(0, 0);
  });
  const isLast = index === steps.length - 1;

  const next = () => {
    clunk(CLUNK.light);
    if (isLast) onClose();
    else setIndex(index + 1);
  };
  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Walkthrough">
      <Highlight box={box} />
      <div ref={card} tabIndex={-1} className="tour-card panel" style={cardPosition(box)}>
        <div className="flex justify-between items-center">
          <h2 className="paper-label title">{step.title}</h2>
          <span className="text-xs text-paper/70">
            {index + 1} of {steps.length}
          </span>
        </div>
        <p className="text-sm">{step.text}</p>
        {step.setup && (
          <Field
            label="Your name (optional)"
            value={name}
            maxLength={LIMITS.nameChars}
            onChange={(event) => setNameText(event.target.value)}
          />
        )}
        {step.setup && (
          <SettingSwitch
            label="Flashing lights"
            on={settings.flashing}
            onChange={(on) => setSetting('flashing', on)}
          />
        )}
        <div className="flex gap-2">
          {!isLast && (
            <Button className="text-xs px-3" onClick={onClose}>
              SKIP
            </Button>
          )}
          {index > 0 && (
            <Button className="text-xs px-3" onClick={() => setIndex(index - 1)}>
              BACK
            </Button>
          )}
          <Button look="primary" className="flex-1 text-sm" onClick={next}>
            {isLast ? 'START' : 'NEXT'}
          </Button>
        </div>
      </div>
    </div>
  );
}
