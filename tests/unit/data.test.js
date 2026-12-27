import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';
import * as publicData from '../../src/data/index.js';
import * as storeModule from '../../src/data/store.js';
import { readAllTapes } from '../../src/data/tapes.js';
import { replaceAllTapes } from '../../src/data/database.js';
import {
  BLANK,
  hydrate,
  hydrateCase,
  hydrateHunt,
  hydrateTape,
  MIGRATIONS,
  SCHEMA_VERSION,
} from '../../src/data/schema.js';

const store = { ...storeModule, ...publicData };

const wipe = async () => {
  localStorage.clear();
  await new Promise((r) => {
    const q = indexedDB.deleteDatabase('aethervox-db');
    q.onsuccess = q.onerror = q.onblocked = r;
  });
  store.resetForTests();
};
beforeEach(wipe);

const sample = (o = {}) => ({
  id: 'a1',
  ts: 1_700_000_000_000,
  peak: 12.3,
  spirit: 'Ebenezer',
  notes: 'cold',
  by: 'Jo',
  tapeId: 't1',
  ...o,
});

/** Written out here, not made by the hunt engine: this test must work without it (see HOW-TO, "Undo a bad release"). */
const aHunt = hydrateHunt({ ghost: 'hollis', phase: 'fork', clue: 2, won: [0], trust: 3, items: ['key'] });

describe('hydrate', () => {
  it('never throws and always returns clean values (fuzz)', () => {
    fc.assert(
      fc.property(fc.anything(), (x) => {
        const s = hydrate(x);
        expect(s.schemaVersion).toBe(SCHEMA_VERSION);
        expect(Array.isArray(s.cases) && Array.isArray(s.seance)).toBe(true);
        expect(s.cases.length).toBeLessThanOrEqual(2000);
        for (const c of s.cases) {
          expect(Number.isFinite(c.ts)).toBe(true);
          expect(c.peak).toBeGreaterThanOrEqual(0);
          expect(c.peak).toBeLessThanOrEqual(99.9);
          expect(c.notes.length).toBeLessThanOrEqual(4000);
        }
        expect(typeof s.settings.sound).toBe('boolean');
      }),
      { numRuns: 300 },
    );
  });
  it('is idempotent', () => {
    fc.assert(
      fc.property(fc.anything(), (x) => {
        const once = hydrate(x);
        expect(hydrate(JSON.parse(JSON.stringify(once)))).toEqual(once);
      }),
      { numRuns: 200 },
    );
  });
  it('drops unknown and prototype keys', () => {
    const s = hydrate(
      JSON.parse('{"__proto__":{"x":1},"evil":1,"cases":[{"id":"z","ts":5,"__proto__":{"y":1}}]}'),
    );
    expect(s.evil).toBeUndefined();
    expect({}.x).toBeUndefined();
    expect(s.cases[0].y).toBeUndefined();
  });
  it('caps huge strings and clamps numbers', () => {
    const c = hydrateCase({ ts: 1, peak: 1e9, spirit: 'x'.repeat(1e5), notes: 'y'.repeat(1e6) });
    expect(c.peak).toBe(99.9);
    expect(c.spirit.length).toBe(80);
    expect(c.notes.length).toBe(4000);
  });
});

describe('everything survives a reload', () => {
  it('cases, name, seance and every setting round-trip', async () => {
    await store.load();
    store.addCase(sample());
    store.setName('  Jo Ghost ');
    store.setSeance(['Ebenezer', 'Come closer']);
    store.setHunt(aHunt);
    store.addEnding('hollis:freed');
    store.setCaseDraft({ notes: 'half a thought' });
    store.setSetting('sound', false);
    store.setSetting('haptics', false);
    store.setSetting('keepAwake', false);
    store.setSetting('flashing', false);
    store.setSetting('cameraLight', true);
    store.setLastSeenVersion('1.0.0');
    store.setSetting('installDismissed', 456);
    store.setSetting('landingSeen', true);
    store.setSetting('tourDone', true);
    store.markBackedUp();
    store.addCase(sample({ id: 'a2' })); // casesSinceBackup is now 1, not its default 0
    await store.flush();
    const before = JSON.parse(JSON.stringify(store.getState()));
    // Forgot a field in this test? Then it still has its default value, and this test would prove nothing about it.
    const { schemaVersion, settings, ...rest } = BLANK();
    expect(schemaVersion).toBe(before.schemaVersion);
    for (const [key, value] of Object.entries(rest)) expect(before[key], key).not.toEqual(value);
    for (const [key, value] of Object.entries(settings)) expect(before.settings[key], key).not.toEqual(value);
    store.resetForTests();
    await store.load();
    expect(store.getState()).toEqual(before);
    expect(store.getState().profile.name).toBe('Jo Ghost');
  });
});

describe('storage fallbacks', () => {
  it('uses the localStorage mirror when IndexedDB is unavailable', async () => {
    await store.load();
    store.addCase(sample());
    await store.flush();
    const real = globalThis.indexedDB;
    // simulate a profile where IndexedDB is blocked
    Object.defineProperty(globalThis, 'indexedDB', { value: undefined, configurable: true });
    store.resetForTests();
    await store.load();
    expect(store.getState().cases).toHaveLength(1);
    Object.defineProperty(globalThis, 'indexedDB', { value: real, configurable: true });
  });
  it('picks the copy with the newer _saved', async () => {
    await store.load();
    store.addCase(sample({ id: 'old' }));
    await store.flush();
    const mirror = JSON.parse(localStorage.getItem('aethervox-state'));
    mirror.cases = [sample({ id: 'newer' })];
    mirror._saved = Date.now() + 5000;
    localStorage.setItem('aethervox-state', JSON.stringify(mirror));
    store.resetForTests();
    await store.load();
    expect(store.getState().cases.map((c) => c.id)).toEqual(['newer']);
  });
  it('flags a full disk and recovers', async () => {
    await store.load();
    const seen = [];
    store.onStatus((s) => seen.push(s.level + (s.quota ? ':quota' : '')));
    const q = Object.assign(new Error('full'), { name: 'QuotaExceededError', code: 22 });
    const ls = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw q;
    });
    const idb = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw q;
    });
    store.addCase(sample());
    await store.flush();
    expect(store.getStatus()).toEqual({ level: 'failed', quota: true });
    ls.mockRestore();
    idb.mockRestore();
    store.addCase(sample({ id: 'b' }));
    await store.flush();
    expect(store.getStatus().level).toBe('ok');
    expect(seen).toContain('failed:quota');
  });
  it('flushes pending edits when the app goes to the background', async () => {
    await store.load();
    store.startSync();
    store.addCase(sample());
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    expect(JSON.parse(localStorage.getItem('aethervox-state'))?.cases).toHaveLength(1); // at once, no waiting
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
  });
});

describe('backup and restore', () => {
  it('round-trips every field to a fresh device', async () => {
    await store.load();
    store.addCase(sample());
    store.setName('Jo');
    store.setSeance(['Hannah']);
    store.setHunt(aHunt);
    store.addEnding('hollis:freed');
    const file = await store.buildBackup();
    await wipe();
    await store.load();
    expect(await store.importBackup(file)).toBe(1);
    expect(store.getState().cases[0]).toEqual(sample());
    expect(store.getState().profile.name).toBe('Jo');
    expect(store.getState().seance).toEqual(['Hannah']);
    expect(store.getState().hunt).toEqual(aHunt);
    expect(store.getState().endings).toEqual(['hollis:freed']);
  });
  const attempts = {
    truncated: (f) => f.slice(0, f.length / 2),
    'not json': () => 'hello',
    'foreign app': (f) => f.replace('"aether-vox"', '"other-app"'),
    'newer schema': (f) => f.replace('"schemaVersion":1', '"schemaVersion":99'),
    'no data': () => JSON.stringify({ app: 'aether-vox', schemaVersion: 1 }),
    huge: () => ' '.repeat(21 * 1024 * 1024),
  };
  for (const [name, mk] of Object.entries(attempts)) {
    it(`refuses a ${name} file and changes nothing`, async () => {
      await store.load();
      store.addCase(sample());
      const keep = JSON.stringify(store.getState());
      await expect(store.importBackup(mk(await store.buildBackup()))).rejects.toThrow();
      expect(JSON.stringify(store.getState())).toBe(keep);
    });
  }
  it('survives prototype-pollution keys', async () => {
    await store.load();
    await store.importBackup(
      '{"app":"aether-vox","schemaVersion":1,"data":{"cases":[{"id":"p","ts":9,"__proto__":{"polluted":1}}],"__proto__":{"polluted":1}}}',
    );
    expect({}.polluted).toBeUndefined();
  });
  it('an older backup does not take away a hunt, found endings or the name', async () => {
    await store.load();
    store.setName('Jo');
    store.setHunt(aHunt);
    store.addEnding('hollis:freed');
    await store.importBackup(
      JSON.stringify({
        app: 'aether-vox',
        schemaVersion: 1,
        data: { cases: [], profile: { name: '' }, endings: ['agatha:banished'] },
      }),
    );
    expect(store.getState().hunt).toEqual(aHunt);
    expect(store.getState().endings).toEqual(['hollis:freed', 'agatha:banished']);
    expect(store.getState().profile.name).toBe('Jo');
  });
  it('undo restores the data from before the import', async () => {
    await store.load();
    store.addCase(sample({ id: 'mine' }));
    await store.flush();
    const other = JSON.stringify({
      app: 'aether-vox',
      schemaVersion: 1,
      data: { cases: [sample({ id: 'theirs' })] },
    });
    await store.importBackup(other);
    expect(store.getState().cases.map((c) => c.id)).toEqual(['theirs']);
    await store.undoImport();
    expect(store.getState().cases.map((c) => c.id)).toEqual(['mine']);
  });
  it('rolls the import back when saving fails', async () => {
    await store.load();
    store.addCase(sample({ id: 'mine' }));
    await store.flush();
    const q = Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    const a = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw q;
    });
    const b = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw q;
    });
    const other = JSON.stringify({
      app: 'aether-vox',
      schemaVersion: 1,
      data: { cases: [sample({ id: 'theirs' })] },
    });
    await expect(store.importBackup(other)).rejects.toThrow(/NOT APPLIED/);
    a.mockRestore();
    b.mockRestore();
    expect(store.getState().cases.map((c) => c.id)).toEqual(['mine']);
  });
});

describe('erase all and start over', () => {
  it('removes both stores and a reload finds a blank app', async () => {
    await store.load();
    store.addCase(sample());
    store.setName('Jo');
    store.setSetting('sound', false);
    await store.flush();
    await store.eraseAll();
    expect(localStorage.getItem('aethervox-state')).toBeNull();
    store.resetForTests();
    await store.load();
    const s = store.getState();
    expect(s.cases).toEqual([]);
    expect(s.profile.name).toBe('');
    expect(s.settings.sound).toBe(true);
  });
  it('is not undone by a pending save', async () => {
    await store.load();
    store.addCase(sample()); // save still pending (150 ms)
    await store.eraseAll();
    await new Promise((r) => setTimeout(r, 300));
    expect(localStorage.getItem('aethervox-state')).toBeNull();
  });
});

describe('backup reminder', () => {
  it('asks after 5 new cases or 30 days, never with nothing to lose', async () => {
    await store.load();
    expect(store.backupDue()).toBe(false);
    store.addCase(sample({ id: '1' }));
    store.markBackedUp();
    store.addCase(sample({ id: '2' }));
    expect(store.backupDue()).toBe(false);
    for (let i = 3; i < 8; i++) store.addCase(sample({ id: String(i) }));
    expect(store.backupDue()).toBe(true);
    store.markBackedUp();
    expect(store.backupDue()).toBe(false);
    store.update((s) => {
      s.lastBackup = Date.now() - 31 * 864e5;
    });
    expect(store.backupDue()).toBe(true);
  });
});

describe('EVP tapes', () => {
  const tape = (o = {}) => ({
    id: 't1',
    ts: 5,
    dur: 5,
    mime: 'audio/webm',
    data: new Uint8Array([1, 2, 3, 4]).buffer,
    ...o,
  });
  it('saves, categorizes, grades and survives a reload', async () => {
    await store.load();
    await store.addTape(tape());
    await store.updateTape('t1', { category: 'whisper', grade: 'B', title: 'Attic' });
    store.resetForTests();
    await store.load();
    const [t] = await store.listTapes();
    expect(t).toMatchObject({ id: 't1', category: 'whisper', grade: 'B', title: 'Attic' });
    expect([...new Uint8Array(t.data)]).toEqual([1, 2, 3, 4]);
  });
  it('rejects unknown categories and grades', async () => {
    expect(hydrateTape(tape({ category: 'evil', grade: 'Z' }))).toMatchObject({
      category: 'unsorted',
      grade: '',
    });
    expect(hydrateTape(tape({ data: new ArrayBuffer(0) }))).toBeNull();
    expect(hydrateTape(tape({ data: 'not audio' }))).toBeNull();
  });
  it('round-trips through a backup file including the audio bytes', async () => {
    await store.load();
    await store.addTape(tape());
    await store.updateTape('t1', { category: 'knock', grade: 'A' });
    const file = await store.buildBackup();
    await wipe();
    await store.load();
    expect(await store.listTapes()).toHaveLength(0);
    await store.importBackup(file);
    const [t] = await store.listTapes();
    expect(t).toMatchObject({ category: 'knock', grade: 'A' });
    expect([...new Uint8Array(t.data)]).toEqual([1, 2, 3, 4]);
  });
  it('undo import also brings the old tapes back', async () => {
    await store.load();
    await store.addTape(tape({ id: 'mine' }));
    await store.importBackup(
      JSON.stringify({ app: 'aether-vox', schemaVersion: 1, data: { cases: [], tapes: [] } }),
    );
    expect(await store.listTapes()).toHaveLength(0);
    await store.undoImport();
    expect((await store.listTapes()).map((t) => t.id)).toEqual(['mine']);
  });
  it('erase all removes the tapes', async () => {
    await store.load();
    await store.addTape(tape());
    await store.eraseAll();
    expect(await store.listTapes()).toHaveLength(0);
  });
  it('refuses a 61st tape', async () => {
    await store.load();
    for (let i = 0; i < store.LIMITS.tapes; i++) await store.addTape(tape({ id: `x${i}` }));
    await expect(store.addTape(tape({ id: 'extra' }))).rejects.toThrow(/library is full/);
  });
});

describe('tape edits', () => {
  it('a failed library swap leaves the old tapes in place', async () => {
    await store.load();
    const tape = { id: 'keep', ts: 1, dur: 5, mime: 'audio/webm', data: new Uint8Array([9]).buffer };
    await store.addTape(tape);
    const cannotBeStored = { ...tape, id: 'bad', broken: () => {} };
    await replaceAllTapes([cannotBeStored]).catch(() => {});
    expect((await store.listTapes()).map((t) => t.id)).toEqual(['keep']);
  });
  it('quick edits in a row never overwrite each other', async () => {
    await store.load();
    await store.addTape({ id: 'q', ts: 1, dur: 5, mime: 'audio/webm', data: new Uint8Array([9]).buffer });
    await Promise.all([
      store.updateTape('q', { category: 'whisper' }),
      store.updateTape('q', { grade: 'B' }),
      store.updateTape('q', { title: 'Attic' }),
    ]);
    expect((await store.listTapes())[0]).toMatchObject({ category: 'whisper', grade: 'B', title: 'Attic' });
  });
});

describe('nothing is lost quietly', () => {
  const tape = { id: 't', ts: 1, dur: 5, mime: 'audio/webm', data: new Uint8Array([9]).buffer };

  it('says so when the case files are full', async () => {
    await store.load();
    const full = Array.from({ length: store.LIMITS.cases }, (_, i) => sample({ id: `c${i}` }));
    store.update((s) => {
      s.cases = full;
    });
    expect(store.addCase(sample({ id: 'extra' }))).toBe(false);
  });

  it('refuses to make a backup without the tapes when they cannot be read', async () => {
    await store.load();
    await store.addTape(tape);
    const broken = vi.spyOn(IDBObjectStore.prototype, 'getAll').mockImplementation(() => {
      throw new Error('disk trouble');
    });
    await expect(readAllTapes()).rejects.toThrow();
    await expect(store.buildBackup()).rejects.toThrow();
    broken.mockRestore();
  });

  it('never writes over saved data it could not open', async () => {
    await store.load();
    const old = JSON.stringify({ schemaVersion: SCHEMA_VERSION, _saved: Date.now(), cases: [sample()] });
    localStorage.setItem('aethervox-state', old);
    const broken = vi.spyOn(Number.prototype, 'toFixed').mockImplementation(() => {
      throw new Error('stands in for a faulty migration');
    });
    await store.load();
    broken.mockRestore();
    expect(store.getStatus().level).toBe('unreadable');
    store.setName('Jo');
    await store.flush();
    expect(localStorage.getItem('aethervox-state')).toBe(old);
  });
});

describe('loading and saving at awkward moments', () => {
  const saved = (o) => JSON.stringify({ schemaVersion: SCHEMA_VERSION, cases: [sample()], ...o });

  it('an edit made before loading finishes never replaces the saved data', async () => {
    localStorage.setItem('aethervox-state', saved({ _saved: 1000 }));
    store.setSetting('sound', false); // tapped too early
    await store.flush();
    expect(JSON.parse(localStorage.getItem('aethervox-state')).cases).toHaveLength(1);
    await store.load();
    expect(store.getState().cases).toHaveLength(1);
  });

  it('refuses a backup while the saved data cannot be read', async () => {
    localStorage.setItem('aethervox-state', saved({ _saved: 1000 }));
    const broken = vi.spyOn(Number.prototype, 'toFixed').mockImplementation(() => {
      throw new Error('stands in for a faulty migration');
    });
    await store.load();
    broken.mockRestore();
    await expect(store.buildBackup()).rejects.toThrow(/COULD NOT BE READ/);
  });

  it('saves a pending edit when the page closes', async () => {
    await store.load();
    store.startSync();
    store.setName('Jo');
    window.dispatchEvent(new Event('pagehide'));
    expect(JSON.parse(localStorage.getItem('aethervox-state')).profile.name).toBe('Jo');
  });

  it('takes over newer data from another tab, and ignores older', async () => {
    await store.load();
    store.startSync();
    store.addCase(sample({ id: 'mine' }));
    await store.flush();
    const fromTab = async (id, _saved) => {
      localStorage.setItem('aethervox-state', saved({ _saved, cases: [sample({ id })] }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'aethervox-state' }));
      await new Promise((resolve) => setTimeout(resolve, 50));
      return store.getState().cases.map((c) => c.id);
    };
    const loads = vi.spyOn(Storage.prototype, 'getItem');
    expect(await fromTab('older', 1000)).toEqual(['mine']);
    expect(loads).toHaveBeenCalledTimes(1); // looked at the date only, did not reload
    loads.mockRestore();
    expect(await fromTab('newer', Date.now() + 5000)).toEqual(['newer']);
  });

  it('a failed undo can be tried again', async () => {
    await store.load();
    store.addCase(sample({ id: 'mine' }));
    await store.importBackup(JSON.stringify({ app: 'aether-vox', schemaVersion: 1, data: { cases: [] } }));
    const full = vi.spyOn(IDBObjectStore.prototype, 'clear').mockImplementation(() => {
      throw Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    });
    await expect(store.undoImport()).rejects.toThrow(/COULD NOT UNDO/);
    full.mockRestore();
    expect(store.canUndoImport()).toBe(true);
    await store.undoImport();
    expect(store.getState().cases.map((c) => c.id)).toEqual(['mine']);
  });

  it('does not claim a tape is saved when the database fails', async () => {
    await store.load();
    const broken = vi.spyOn(IDBObjectStore.prototype, 'put').mockImplementation(() => {
      throw new Error('disk trouble');
    });
    const tape = { id: 't', ts: 1, dur: 5, mime: 'audio/webm', data: new Uint8Array([9]).buffer };
    await expect(store.addTape(tape)).rejects.toThrow(/could not be saved/);
    broken.mockRestore();
  });
});

describe('small rules', () => {
  it('uses up Séance Script lines in order', async () => {
    await store.load();
    store.setSeance(['one', 'two']);
    expect([store.takeSeanceLine(), store.takeSeanceLine(), store.takeSeanceLine()]).toEqual([
      'one',
      'two',
      null,
    ]);
  });
  it('keeps case dates from long ago', () => {
    const in1890 = Date.UTC(1890, 5, 1);
    expect(hydrateCase({ ts: in1890 }).ts).toBe(in1890);
  });
  it('settings and profile are new objects after a change, so that React notices', async () => {
    await store.load();
    const { settings, profile } = store.getState();
    store.setSetting('sound', false);
    store.setName('Ada');
    expect(store.getState().settings).not.toBe(settings);
    expect(store.getState().profile).not.toBe(profile);
  });
  it('corrects a filed case in place', async () => {
    await store.load();
    store.addCase(sample());
    expect(store.updateCase(sample({ notes: 'warm' }))).toBe(true);
    expect(store.updateCase(sample({ ts: NaN }))).toBe(false);
    expect(store.getState().cases).toEqual([sample({ notes: 'warm' })]);
  });
  it('numbers new tapes after the highest number', () => {
    expect(store.nextTapeTitle([])).toBe('Tape 1');
    expect(store.nextTapeTitle([{ title: 'Tape 3' }, { title: 'Attic' }])).toBe('Tape 4');
  });
  it('has a migration for every older schema version', () => {
    for (let version = 1; version < SCHEMA_VERSION; version += 1)
      expect(MIGRATIONS[version]).toBeTypeOf('function');
  });
});
