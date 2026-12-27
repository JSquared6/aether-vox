import { describe, expect, it } from 'vitest';
import { computeSpectrogram, fft, phosphor, SHOWN_BAND } from '../../src/audio/spectrogram.js';

const RATE = 44100;
const tone = (hz) => Float32Array.from({ length: RATE }, (_, i) => Math.sin((2 * Math.PI * hz * i) / RATE));

describe('spectrogram', () => {
  it('fft finds the frequency of a pure wave', () => {
    const re = Float32Array.from({ length: 64 }, (_, i) => Math.cos((2 * Math.PI * 5 * i) / 64));
    const im = new Float32Array(64);
    fft(re, im);
    const loudness = [...re.slice(0, 32)].map((r, i) => Math.hypot(r, im[i]));
    expect(loudness.indexOf(Math.max(...loudness))).toBe(5);
  });

  it('draws a 4000 Hz tone at the right height', () => {
    const { columns, rows } = computeSpectrogram({ getChannelData: () => tone(4000) });
    const middle = columns[Math.floor(columns.length / 2)];
    const row = middle.indexOf(Math.max(...middle));
    const hz = (row / rows) * SHOWN_BAND * (RATE / 2);
    expect(Math.abs(hz - 4000)).toBeLessThan(150);
  });

  it('colours run from black to bright', () => {
    expect(phosphor(0)).toEqual([0, 0, 0]);
    expect(phosphor(255)).toEqual([255, 244, 200]);
  });
});
