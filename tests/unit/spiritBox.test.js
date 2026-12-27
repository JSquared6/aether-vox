import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setMuted } from '../../src/audio/context.js';
import { connect, setQuiet, speakNext, startSpiritBox, stopSpiritBox } from '../../src/audio/spiritBox.js';
import { NAMES, WORDS } from '../../src/content/spiritWords.js';

const LONGEST_GAP_MS = 8500;
const online = { name: 'online', lang: 'en-GB', localService: false };
const german = { name: 'german', lang: 'de-DE', localService: true };
const english = { name: 'english', lang: 'en-US', localService: true };

let speech;
let script;
let heard;

beforeEach(() => {
  vi.useFakeTimers();
  speech = { getVoices: () => [online, german, english], speak: vi.fn(), cancel: vi.fn() };
  vi.stubGlobal('speechSynthesis', speech);
  vi.stubGlobal(
    'SpeechSynthesisUtterance',
    class {
      constructor(text) {
        this.text = text;
      }
    },
  );
  script = [];
  heard = [];
  connect({
    nextLine: () => script.shift() ?? null,
    onSpoken: (text, isName) => heard.push({ text, isName }),
  });
});
afterEach(() => {
  stopSpiritBox();
  setQuiet(false);
  setMuted(false);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const spoken = () => speech.speak.mock.calls.map(([utterance]) => utterance);

describe('what it says', () => {
  it('keeps quiet while a screen is open, and goes on afterwards', () => {
    setQuiet(true);
    startSpiritBox();
    vi.advanceTimersByTime(10 * LONGEST_GAP_MS);
    expect(heard).toHaveLength(0);
    setQuiet(false);
    vi.advanceTimersByTime(2 * LONGEST_GAP_MS);
    expect(heard.length).toBeGreaterThan(0);
  });

  it('says the Séance Script first, then random words', () => {
    script = ['Hannah', 'Who lives here?'];
    speakNext();
    speakNext();
    speakNext();
    expect(heard.slice(0, 2)).toEqual([
      { text: 'Hannah', isName: true },
      { text: 'Who lives here?', isName: false },
    ]);
    expect([...NAMES, ...WORDS]).toContain(heard[2].text);
    expect(heard[2].isName).toBe(NAMES.includes(heard[2].text));
  });

  it('says every name and word before repeating one', () => {
    const all = [...NAMES, ...WORDS];
    const sayAll = () => {
      heard = [];
      all.forEach(() => speakNext());
      return heard.map(({ text }) => text);
    };
    sayAll(); // earlier tests may have used some up: from here on, two rounds hold each word twice at most
    const counts = new Map();
    for (const text of sayAll()) counts.set(text, (counts.get(text) ?? 0) + 1);
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(2);
    expect(new Set(all).size).toBe(all.length);
  });

  it('only shows the word when the sound is off', () => {
    setMuted(true);
    speakNext();
    expect(heard).toHaveLength(1);
    expect(speech.speak).not.toHaveBeenCalled();
  });

  it('still shows the word on a browser without speech', () => {
    vi.unstubAllGlobals();
    speakNext();
    expect(heard).toHaveLength(1);
  });
});

describe('how it sounds', () => {
  it('uses an installed English voice, low and slow', () => {
    speakNext();
    expect(spoken()[0].voice).toBe(english);
    expect(spoken()[0].pitch).toBeLessThan(0.5);
    expect(spoken()[0].rate).toBeLessThan(0.8);
  });

  it('whispers more quietly', () => {
    speakNext();
    speakNext({ whisper: true });
    expect(spoken()[1].volume).toBeLessThan(spoken()[0].volume);
  });

  it('never picks an online voice, which would be silent offline', () => {
    speech.getVoices = () => [online];
    speakNext();
    expect(spoken()[0].voice).toBeUndefined();
  });
});

describe('the switch', () => {
  it('keeps speaking until it is switched off', () => {
    startSpiritBox();
    startSpiritBox(); // a double tap must not start two
    vi.advanceTimersByTime(LONGEST_GAP_MS * 4);
    const count = heard.length;
    expect(count).toBeGreaterThanOrEqual(4);
    expect(count).toBeLessThanOrEqual(9); // one voice: the shortest gap is 4 s
    stopSpiritBox();
    vi.advanceTimersByTime(LONGEST_GAP_MS * 4);
    expect(heard).toHaveLength(count);
    expect(speech.cancel).toHaveBeenCalled();
  });
});
