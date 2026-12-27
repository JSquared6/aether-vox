import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playClip, recordClip, stopPlayback } from '../../src/audio/evp.js';

const node = () => ({ connect: (next) => next, disconnect: vi.fn(), gain: { value: 0 } });
const samples = () => {
  const data = Float32Array.from([1, 2, 3]);
  return { numberOfChannels: 1, length: 3, sampleRate: 1, duration: 3, getChannelData: () => data };
};
let source;
vi.mock('../../src/audio/context.js', () => ({
  ensureAudio: () => fakeContext,
  setAudioSession: () => {},
  liveAudio: () => ({ ctx: fakeContext, master: node() }),
}));
const fakeContext = {
  sampleRate: 4,
  createGain: node,
  createConvolver: node,
  createBuffer: samples,
  createBufferSource: () => source,
};

beforeEach(() => {
  vi.useFakeTimers();
  source = { ...node(), playbackRate: { value: 1 }, start: vi.fn(), stop: vi.fn() };
});
afterEach(() => {
  stopPlayback();
  vi.useRealTimers();
});

describe('playing a tape', () => {
  it.each([
    ['norm', 1, 3],
    ['slow', 0.75, 4],
    ['rev', 1, 3],
    ['hall', 1, 5.5],
  ])('%s: speed %d, %d seconds', (mode, rate, seconds) => {
    expect(playClip(samples(), mode, () => {})).toBe(seconds);
    expect(source.playbackRate.value).toBe(rate);
  });
  it('rev plays the sound backwards and leaves the tape as it was', () => {
    const tape = samples();
    playClip(tape, 'rev', () => {});
    expect([...source.buffer.getChannelData(0)]).toEqual([3, 2, 1]);
    expect([...tape.getChannelData(0)]).toEqual([1, 2, 3]);
  });
  it('says once that it is over, whether it ends or is stopped', () => {
    const onEnd = vi.fn();
    playClip(samples(), 'norm', onEnd);
    vi.advanceTimersByTime(3000);
    stopPlayback();
    expect(onEnd).toHaveBeenCalledOnce();
  });
});

describe('recording', () => {
  it('switches the microphone off again when permission comes after cancelling', async () => {
    let allow;
    const track = { stop: vi.fn() };
    vi.stubGlobal('MediaRecorder', class {});
    vi.stubGlobal('navigator', {
      mediaDevices: { getUserMedia: () => new Promise((resolve) => (allow = resolve)) },
    });
    const cancel = new AbortController();
    const recording = recordClip({ signal: cancel.signal, onAnalyser: () => {} });
    cancel.abort();
    await expect(recording).rejects.toThrow('Cancelled');
    allow({ getTracks: () => [track] });
    await Promise.resolve();
    await Promise.resolve();
    expect(track.stop).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
