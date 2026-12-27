import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/device/torch.js', () => ({
  torchInit: vi.fn(async () => false),
  torchSet: vi.fn(),
  torchRelease: vi.fn(),
}));
const director = await import('../../src/instrument/director.js');
const { arm, disarm, isActive, setFlashingAllowed, STAGE, subscribe, TIMELINE } = director;

const MAX_SAFE_FLASHES_PER_SECOND = 3;
let seen;
let unsubscribe;

beforeEach(() => {
  vi.useFakeTimers();
  setFlashingAllowed(true);
  seen = [];
  unsubscribe = subscribe((state) => seen.push({ ...state, at: Date.now() }));
});
afterEach(() => {
  disarm();
  unsubscribe();
  vi.useRealTimers();
});

const run = (ms) => vi.advanceTimersByTimeAsync(ms);
const flashStarts = () => seen.filter((s, i) => s.flash && !seen[i - 1]?.flash).map((s) => s.at);

describe('the 3-stage haunting', () => {
  it('goes through the stages in order and ends by itself', async () => {
    arm();
    await run(TIMELINE.endMs + 100);
    const stages = seen.map((s) => s.stage).filter((stage, i, all) => stage !== all[i - 1]);
    expect(stages).toEqual([STAGE.infestation, STAGE.oppression, STAGE.manifestation, STAGE.none]);
    expect(isActive()).toBe(false);
  });

  it('never flashes more than 3 times in any second (photosensitive epilepsy)', async () => {
    arm();
    await run(TIMELINE.endMs + 100);
    const starts = flashStarts();
    expect(starts.length).toBeGreaterThan(2);
    for (const start of starts) {
      const within = starts.filter((t) => t >= start && t < start + 1000).length;
      expect(within).toBeLessThanOrEqual(MAX_SAFE_FLASHES_PER_SECOND);
    }
  });

  it('does not flash when flashing is switched off', async () => {
    setFlashingAllowed(false);
    arm();
    await run(TIMELINE.endMs + 100);
    expect(flashStarts()).toEqual([]);
  });

  it('stops flashing the moment it is switched off', async () => {
    arm();
    await run(TIMELINE.manifestationMs + 800);
    expect(flashStarts().length).toBeGreaterThan(0);
    setFlashingAllowed(false);
    const before = flashStarts().length;
    await run(1500);
    expect(flashStarts().length).toBe(before);
    expect(seen.at(-1).flash).toBe(false);
  });

  it('can be cancelled part-way', async () => {
    arm();
    await run(TIMELINE.manifestationMs + 500);
    disarm();
    const count = seen.length;
    await run(5000);
    expect(seen.at(-1)).toMatchObject({ stage: STAGE.none, flash: false });
    expect(seen.length).toBe(count);
  });
});
