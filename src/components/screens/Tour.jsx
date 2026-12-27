import { useLayoutEffect, useRef, useState } from 'react';
import { clunk, CLUNK } from '../../audio/sounds.js';
import { getState, LIMITS, setName, setSetting } from '../../data/index.js';
import { useDialog } from '../../hooks/useDialog.js';
import { useOnLeave } from '../../hooks/useOnLeave.js';
import { scrollUnitToTop } from '../scroll.js';
import Button from '../ui/Button.jsx';
import Field from '../ui/Field.jsx';
import FlashingSwitch from '../ui/FlashingSwitch.jsx';

const HIGHLIGHT_MARGIN = 6;
const CARD_GAP = 12;
const CARD_MIN_HEIGHT = 220;

/**
 * Where the highlighted control is on screen.
 *
 * @param {string | undefined} selector
 * @returns {DOMRect | null} null for a step without one
 */
function useTarget(selector) {
  const [box, setBox] = useState(/** @type {DOMRect | null} */ (null));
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
 *
 * @param {DOMRect | null} box
 * @returns {React.CSSProperties}
 */
function cardPosition(box) {
  if (!box) return { top: CARD_GAP, bottom: CARD_GAP, margin: 'auto' }; // centred, scrolling if it must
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

/**
 * Darkens everything but the control.
 *
 * @param {{ box: DOMRect | null }} props
 */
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

/**
 * Walks through the controls one at a time.
 *
 * @param {object} props
 * @param {import('../../content/tour.js').TourStep[]} props.steps
 * @param {number} props.index the step to show
 * @param {() => void} props.onNext
 * @param {() => void} props.onBack
 * @param {() => void} props.onSkip
 * @param {() => void} props.onFinish
 * @param {() => void} props.onHunt starts The Hunt
 * @param {boolean} props.powered
 * @param {() => void} props.onPower
 */
export default function Tour({ steps, index, onNext, onBack, onSkip, onFinish, onHunt, powered, onPower }) {
  const [name, setNameText] = useState(getState().profile.name);
  const step = steps[index];
  const box = useTarget(step.sel);
  const card = useRef(/** @type {any} */ (null));
  const skip = () => {
    setSetting('tourDone', true);
    onSkip();
  };
  useDialog(card, skip);
  useOnLeave(() => {
    // However people leave, keep the name and show the unit from the top.
    setName(name);
    scrollUnitToTop();
  });
  const isLast = index === steps.length - 1;

  const next = () => {
    clunk(CLUNK.light);
    if (!isLast) {
      onNext();
      return;
    }
    setSetting('tourDone', true);
    onFinish();
  };
  const goHunting = () => {
    setSetting('tourDone', true);
    onHunt();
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
        <div className="tour-text">
          <p className="text-sm">{step.text}</p>
          {step.setup && (
            <Field
              label="Your name (optional)"
              value={name}
              maxLength={LIMITS.nameChars}
              onChange={(event) => setNameText(event.target.value)}
            />
          )}
          {step.setup && <FlashingSwitch />}
          {step.tryPower && (
            <Button look="brass" disabled={powered} onClick={onPower}>
              {powered ? 'IT IS ON. MOVE YOUR PHONE.' : 'TRY IT: SWITCH IT ON'}
            </Button>
          )}
          {step.offerHunt && (
            <Button look="brass" onClick={goHunting}>
              GO ON YOUR FIRST HUNT
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          {!isLast && (
            <Button className="text-xs px-3" onClick={skip}>
              SKIP
            </Button>
          )}
          {index > 0 && (
            <Button className="text-xs px-3" onClick={onBack}>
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
