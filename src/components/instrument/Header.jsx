import { useDoubleTap, useLongPress } from '../../hooks/useGestures.js';

/**
 * The brass nameplate and corner screws, which hide the two secrets:
 *  - hold the nameplate: opens the Séance Script
 *  - double-tap the top-right screw: starts (or stops) the haunting
 */
export default function Header({ onPlateHeld, onScrewTapped }) {
  const plateGestures = useLongPress(onPlateHeld);
  const tapScrew = useDoubleTap(onScrewTapped);
  return (
    <header className="flex items-start justify-between shrink-0">
      <span className="screw" />
      <div className="nameplate brushed stamped" {...plateGestures}>
        <h1 className="text-[15px] tracking-[.22em]">AETHER VOX</h1>
        <p className="text-[9px] tracking-[.3em]">— MODEL 1974 —</p>
      </div>
      <button type="button" aria-label="Brass corner screw" className="screw turned" onClick={tapScrew} />
    </header>
  );
}
