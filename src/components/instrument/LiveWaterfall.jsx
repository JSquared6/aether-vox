import { useEffect, useRef } from 'react';
import { phosphor, SHOWN_BAND } from '../../audio/spectrogram.js';

const SIZE = { width: 120, height: 64 };
const COLUMN_PX = 2;
const FRAME_MS = 45; // about 22 pictures a second: smooth enough, and kind to the battery
const BRIGHTEN = 1.25;

/** Moves the picture left and draws the newest slice of sound at the right edge. */
function drawColumn(canvas, node) {
  const pen = canvas.getContext('2d');
  const levels = new Uint8Array(node.frequencyBinCount);
  node.getByteFrequencyData(levels);
  pen.drawImage(canvas, -COLUMN_PX, 0);
  for (let y = 0; y < SIZE.height; y += 1) {
    const height = 1 - (y + 1) / SIZE.height; // 0 at the bottom: low pitch
    const level = levels[Math.floor(height * levels.length * SHOWN_BAND)];
    pen.fillStyle = `rgb(${phosphor(level * BRIGHTEN).join()})`;
    pen.fillRect(SIZE.width - COLUMN_PX, y, COLUMN_PX, 1);
  }
}

/** Live scrolling picture of the sound from `getNode()`, an AnalyserNode or null. */
export default function LiveWaterfall({ getNode, active }) {
  const canvas = useRef(null);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setInterval(() => {
      const node = getNode();
      if (node && !document.hidden) drawColumn(canvas.current, node);
    }, FRAME_MS);
    return () => clearInterval(timer);
  }, [active, getNode]);
  return (
    <div className="flex-1 min-w-0 flex flex-col gap-1" data-help="waterfall">
      <canvas ref={canvas} {...SIZE} className="waterfall" role="img" aria-label="Live sound waterfall" />
      <span className="dymo self-start">SOUND PICTURE</span>
    </div>
  );
}
