import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  readSensors,
  resetSensorBaseline,
  startSensors,
  stopSensors,
  twitch,
} from '../../src/instrument/sensors.js';

const STILL = { x: 0, y: 0, z: 9.8 };
const move = (acceleration, spin) =>
  window.dispatchEvent(
    Object.assign(new Event('devicemotion'), {
      accelerationIncludingGravity: acceleration,
      rotationRate: spin,
    }),
  );
const turn = (alpha, beta = 0) =>
  window.dispatchEvent(Object.assign(new Event('deviceorientation'), { alpha, beta, gamma: 0 }));

let now;
beforeEach(() => {
  now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (now += 100)); // 0.1 s between events
});
afterEach(() => {
  stopSensors();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('movement', () => {
  it('shows SIM until a phone reports movement, then MOTION', async () => {
    await startSensors();
    move({ x: null, y: null, z: null }); // what a computer sends
    expect(readSensors(0).source).toBe('SIM');
    move(STILL);
    expect(readSensors(0).source).toBe('MOTION');
  });

  it('ignores a phone lying still, reacts to a shake, and calms down again', async () => {
    await startSensors();
    move(STILL);
    move(STILL);
    expect(readSensors(0).fieldMg).toBe(0);
    move({ x: 5, y: 0, z: 9.8 });
    const kick = readSensors(0).fieldMg;
    expect(kick).toBeGreaterThan(1);
    expect(readSensors(1).fieldMg).toBeLessThan(kick / 5);
  });

  it('caps a violent shake', async () => {
    await startSensors();
    move(STILL);
    move({ x: 500, y: 500, z: 500 });
    expect(readSensors(0).fieldMg).toBe(12);
  });

  it('treats a turn from 359 to 1 degrees as 2 degrees, not 358', async () => {
    await startSensors();
    turn(359);
    turn(1);
    expect(readSensors(0).fieldMg).toBeCloseTo(0.4); // 2 degrees in 0.1 s, times 0.02
  });
});

describe('permission (iPhone)', () => {
  it('asks, and carries on without sensors when refused', async () => {
    const requestPermission = vi.fn(() => Promise.reject(new Error('refused')));
    vi.stubGlobal('DeviceMotionEvent', { requestPermission });
    await expect(startSensors()).resolves.toBeUndefined();
    expect(requestPermission).toHaveBeenCalledOnce();
    expect(readSensors(0)).toEqual({ fieldMg: 0, source: 'SIM' });
  });

  it('does not start when power went off while the question was open', async () => {
    let answer;
    vi.stubGlobal('DeviceMotionEvent', {
      requestPermission: () => new Promise((resolve) => (answer = resolve)),
    });
    const starting = startSensors();
    stopSensors();
    answer('granted');
    await starting;
    move(STILL);
    expect(readSensors(0).source).toBe('SIM');
  });
});

describe('magnetometer', () => {
  let sensor;
  beforeEach(() => {
    vi.stubGlobal(
      'Magnetometer',
      class extends EventTarget {
        constructor() {
          super();
          sensor = this;
          this.start = vi.fn();
          this.stop = vi.fn();
        }
      },
    );
  });
  const read = (x, times = 20) => {
    Object.assign(sensor, { x, y: 0, z: 0 });
    for (let i = 0; i < times; i += 1) sensor.dispatchEvent(new Event('reading'));
  };

  it('measures the change from where it started, in milligauss', async () => {
    await startSensors();
    read(40);
    expect(readSensors(0)).toEqual({ fieldMg: 0, source: 'MAG' });
    read(41); // 1 microtesla more is 10 mG
    expect(readSensors(0).fieldMg).toBeCloseTo(10, 1);
  });

  it('Zero Calibrate makes the present field the new zero', async () => {
    await startSensors();
    read(40);
    read(45);
    resetSensorBaseline();
    read(45);
    expect(readSensors(0).fieldMg).toBe(0);
  });

  it('is switched off with the unit', async () => {
    await startSensors();
    stopSensors();
    expect(sensor.stop).toHaveBeenCalledOnce();
  });
});

it('the haunting can twitch the needle without any sensor', () => {
  twitch(2);
  expect(readSensors(0).fieldMg).toBe(2);
});
