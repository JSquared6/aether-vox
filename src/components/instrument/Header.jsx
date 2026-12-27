import { useDoubleTap, useLongPress } from '../../hooks/useGestures.js';

/**
 * The brass nameplate and corner screws, which hide the two secrets:
 *  - hold the nameplate: opens the Séance Script
 *  - double-tap the top-right screw: starts (or stops) the haunting
 *
 * @param {{ onPlateHeld: () => void, onScrewTapped: () => void }} props
 */
export default function Header({ onPlateHeld, onScrewTapped }) {
  const plateGestures = useLongPress(onPlateHeld);
  const tapScrew = useDoubleTap(onScrewTapped);
  return (
    <header className="flex items-start justify-between shrink-0">
      <span className="screw" />
      <h1 className="sr-only">Aether Vox</h1>
      <div
        role="button"
        tabIndex={0}
        aria-label="Brass nameplate"
        className="nameplate brushed stamped"
        {...plateGestures}
      >
        <p className="text-[15px] font-bold tracking-[.22em]">AETHER VOX</p>
        <p className="text-xs tracking-[.15em]">— MODEL 1974 —</p>
      </div>
      <button type="button" aria-label="Brass corner screw" className="screw turned" onClick={tapScrew} />
    </header>
  );
}
