import { useEffect, useRef } from 'react';
import { computeSpectrogram, phosphor } from '../../audio/spectrogram.js';

/**
 * A recording as a picture.
 *
 * @param {{ buffer: AudioBuffer | null }} props null while the tape is still loading
 */
export default function TapeSpectrogram({ buffer }) {
  const canvas = useRef(/** @type {any} */ (null));
  useEffect(() => {
    if (!buffer) return;
    const { columns, rows } = computeSpectrogram(buffer);
    canvas.current.width = columns.length;
    canvas.current.height = rows;
    const pen = canvas.current.getContext('2d');
    columns.forEach((levels, x) =>
      levels.forEach((level, row) => {
        pen.fillStyle = `rgb(${phosphor(level).join()})`;
        pen.fillRect(x, rows - 1 - row, 1, 1);
      }),
    );
  }, [buffer]);
  return (
    <canvas
      ref={canvas}
      className="waterfall tall"
      role="img"
      aria-label="Spectrogram: time runs left to right, pitch goes up"
    />
  );
}
