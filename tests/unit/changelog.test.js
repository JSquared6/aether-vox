import { describe, it, expect } from 'vitest';
import { compareVersions, entriesSince, RELEASES } from '../../src/content/changelog.js';

describe('release notes', () => {
  it('compares versions numerically, not alphabetically', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareVersions('1.0.0', '1.0.0')).toBe(0);
    expect(compareVersions('0.9.9', '1.0.0')).toBeLessThan(0);
    expect(compareVersions('1.0', '1.0.0')).toBe(0);
  });
  it('shows only what is newer than the last version seen', () => {
    expect(entriesSince('').length).toBe(RELEASES.length);
    expect(entriesSince(RELEASES[0].version)).toEqual([]);
    expect(entriesSince('0.0.1').length).toBe(RELEASES.length);
  });
  it('lists the newest release first', () => {
    for (let i = 1; i < RELEASES.length; i++)
      expect(compareVersions(RELEASES[i - 1].version, RELEASES[i].version)).toBeGreaterThan(0);
  });
});
