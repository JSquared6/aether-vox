import { useRef } from 'react';
import { clunk, CLUNK } from '../../audio/sounds.js';
import { useDialog } from '../../hooks/useDialog.js';
import Button from './Button.jsx';

/**
 * A drawer that slides up over the unit. Closes with ✕, the dark area behind it, Escape or Back.
 *
 * @param {object} props
 * @param {string} props.title
 * @param {boolean} [props.tall] always full height, so that tabs stay where they are when their content changes
 * @param {() => void} props.onClose
 * @param {React.ReactNode} props.children
 */
export default function Sheet({ title, tall = false, onClose, children }) {
  const panel = useRef(/** @type {any} */ (null));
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
        className={`sheet walnut ${tall ? 'tall' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="sheet-head">
          <h2 className="paper-label title">{title}</h2>
          <Button onClick={close} aria-label="Close">
            ✕
          </Button>
        </div>
        <div className="sheet-scroll flex-1 leather rounded-t-lg p-4 flex flex-col gap-3">{children}</div>
      </section>
    </>
  );
}
