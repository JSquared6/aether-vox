/**
 * Draws sound as a picture: time runs left to right, pitch goes up, brighter means louder.
 * Uses a standard radix-2 FFT, so FFT_SIZE must be a power of two.
 *
 * @module
 */
const FFT_SIZE = 512;
const ROWS = 160;
const MAX_COLUMNS = 360;
const QUIETEST_DB = -90; // drawn as black
const DB_PER_DECADE = 20;
const TINY = 1e-9; // keeps log10 away from zero
const BRIGHTEST = 255;

/** Share of the frequency range shown. The top is nearly empty for voices, so it is left out. */
export const SHOWN_BAND = 0.72;

/** Glowing-phosphor colours: at each brightness (0 to 1), an [r, g, b]. In between, they blend. */
const PHOSPHOR = [
  { at: 0, rgb: [0, 0, 0] },
  { at: 0.5, rgb: [40, 14, 0] },
  { at: 0.85, rgb: [255, 164, 20] },
  { at: 1, rgb: [255, 244, 200] },
];

/**
 * The colour for a brightness from 0 to 255.
 *
 * @param {number} brightness
 * @returns {number[]} [red, green, blue], each 0 to 255
 */
export function phosphor(brightness) {
  const level = Math.min(1, brightness / BRIGHTEST);
  const upper = Math.max(
    1,
    PHOSPHOR.findIndex((stop) => stop.at >= level),
  );
  const from = PHOSPHOR[upper - 1];
  const to = PHOSPHOR[upper];
  const blend = (level - from.at) / (to.at - from.at);
  return from.rgb.map((channel, i) => Math.round(channel + (to.rgb[i] - channel) * blend));
}

/**
 * Puts samples in the order the FFT needs: each index with its binary digits reversed.
 *
 * @param {Float32Array} re
 * @param {Float32Array} im
 */
function reorder(re, im) {
  let target = 0;
  for (let i = 1; i < re.length; i += 1) {
    let bit = re.length >> 1;
    while (target & bit) {
      target ^= bit;
      bit >>= 1;
    }
    target ^= bit;
    if (i < target) {
      [re[i], re[target]] = [re[target], re[i]];
      [im[i], im[target]] = [im[target], im[i]];
    }
  }
}

/**
 * Fast Fourier transform: turns a slice of sound into the strength of each pitch in it. Works in place.
 *
 * @param {Float32Array} re real parts; the length must be a power of two
 * @param {Float32Array} im imaginary parts, just as long; all 0 for sound
 */
export function fft(re, im) {
  reorder(re, im);
  for (let size = 2; size <= re.length; size *= 2) {
    const half = size / 2;
    const step = (-2 * Math.PI) / size;
    for (let start = 0; start < re.length; start += size) {
      for (let k = 0; k < half; k += 1) {
        const cos = Math.cos(step * k);
        const sin = Math.sin(step * k);
        const a = start + k;
        const b = a + half;
        const oddRe = re[b] * cos - im[b] * sin;
        const oddIm = re[b] * sin + im[b] * cos;
        re[b] = re[a] - oddRe;
        im[b] = im[a] - oddIm;
        re[a] += oddRe;
        im[a] += oddIm;
      }
    }
  }
}

/**
 * Loudness (0 to 255) of each row for the slice of sound starting at `offset`; row 0 is the lowest pitch.
 *
 * @param {Float32Array} samples
 * @param {number} offset index of the slice's first sample
 * @returns {Uint8Array}
 */
function analyseColumn(samples, offset) {
  const re = new Float32Array(FFT_SIZE);
  const im = new Float32Array(FFT_SIZE);
  for (let i = 0; i < FFT_SIZE; i += 1) {
    const hann = (1 - Math.cos((2 * Math.PI * i) / (FFT_SIZE - 1))) / 2; // fades the slice's edges
    re[i] = (samples[offset + i] ?? 0) * hann;
  }
  fft(re, im);
  const shownBins = (FFT_SIZE / 2) * SHOWN_BAND;
  return Uint8Array.from({ length: ROWS }, (_, row) => {
    const bin = Math.floor((row / ROWS) * shownBins);
    const decibels = DB_PER_DECADE * Math.log10(Math.hypot(re[bin], im[bin]) / FFT_SIZE + TINY);
    const level = Math.min(1, Math.max(0, 1 - decibels / QUIETEST_DB));
    return Math.round(level * BRIGHTEST);
  });
}

/**
 * Turns a recording into a picture.
 *
 * @param {AudioBuffer} buffer
 * @returns {{ columns: Uint8Array[], rows: number }} one list of `rows` loudness values (0 to 255) per moment in time
 */
export function computeSpectrogram(buffer) {
  const samples = buffer.getChannelData(0);
  const step = Math.max(FFT_SIZE, Math.ceil(samples.length / MAX_COLUMNS));
  const columns = [];
  for (let offset = 0; offset < samples.length; offset += step) columns.push(analyseColumn(samples, offset));
  return { columns, rows: ROWS };
}
