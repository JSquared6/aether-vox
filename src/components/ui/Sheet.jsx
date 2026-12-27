import { useRef } from 'react';
import { clunk, CLUNK } from '../../audio/sounds.js';
import { useDialog } from '../../hooks/useDialog.js';
import Button from './Button.jsx';

/** A drawer that slides up over the unit. Closes with ✕, the dark area behind it, Escape or Back. */
export default function Sheet({ title, onClose, children }) {
  const panel = useRef(null);
  useDialog(panel, onClose);
  const close = () => {
    clunk(CLUNK.key);
    onClose();
  };
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <section
        ref={panel}
        tabIndex={-1}
        className="sheet walnut"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-center justify-between px-4 pt-3 pb-2">
          <h2 className="paper-label title">{title}</h2>
          <Button onClick={close} aria-label="Close">
            ✕
          </Button>
        </div>
        <div className="sheet-scroll leather rounded-t-lg p-4 flex flex-col gap-3">{children}</div>
      </section>
    </>
  );
}
