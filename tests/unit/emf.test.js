import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GAUGE_MAX_MG, getPeak, setHaunt, setLive, subscribe, zero } from '../../src/instrument/emf.js';

let readings;
let unsubscribe;
const last = () => readings.at(-1).fieldMg;
const run = (ms) => vi.advanceTimersByTime(ms);

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'performance',
      'setTimeout',
      'clearTimeout',
      'Date',
    ],
  });
  readings = [];
  unsubscribe = subscribe((reading) => readings.push(reading));
});
afterEach(() => {
  setHaunt();
  setLive(false);
  run(10000);
  unsubscribe();
  vi.useRealTimers();
});

describe('EMF meter', () => {
  it('idles low when powered', () => {
    setLive(true);
    run(5000);
    expect(readings.length).toBeGreaterThan(100);
    expect(last()).toBeLessThan(GAUGE_MAX_MG / 2);
  });

  it('swings to full scale in the haunting and never past it', () => {
    setLive(true);
    setHaunt({ fieldMg: 40 });
    run(3000);
    expect(last()).toBeGreaterThan(GAUGE_MAX_MG - 1);
    expect(Math.max(...readings.map((r) => r.fieldMg))).toBeLessThanOrEqual(GAUGE_MAX_MG);
    expect(Math.min(...readings.map((r) => r.fieldMg))).toBeGreaterThanOrEqual(0);
  });

  it('falls back to zero and stops working when switched off', () => {
    setLive(true);
    run(2000);
    setLive(false);
    run(10000);
    expect(last()).toBeLessThan(0.1);
    const count = readings.length;
    run(2000);
    expect(readings.length).toBe(count);
  });

  it('Zero Calibrate forgets the peak', () => {
    setLive(true);
    setHaunt({ fieldMg: 40 });
    run(3000);
    expect(getPeak()).toBe(GAUGE_MAX_MG);
    setHaunt();
    run(5000);
    zero();
    run(1000);
    expect(getPeak()).toBeLessThan(GAUGE_MAX_MG / 2);
  });
});
