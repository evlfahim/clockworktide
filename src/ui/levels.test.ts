import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

const store = new Map<string, string>();
beforeAll(() => {
  (globalThis as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    length: 0,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
  } as Storage;
});
import { validateLevel } from '../engine';
import { LEVELS, getLevel, isUnlocked, totalStars } from './levels';

beforeEach(() => store.clear());

describe('levels', () => {
  it('all levels pass validation', () => {
    for (const lvl of LEVELS) {
      const r = validateLevel(lvl);
      expect(r.errors).toEqual([]);
      expect(r.ok).toBe(true);
    }
  });

  it('getLevel throws on out-of-range index', () => {
    expect(() => getLevel(99)).toThrow();
  });

  it('first level is unlocked, later levels locked until previous won', () => {
    expect(isUnlocked(0)).toBe(true);
    expect(isUnlocked(1)).toBe(false);
    store.set(
      'clockworktide:best:' + LEVELS[0].id,
      JSON.stringify({ levelId: LEVELS[0].id, bestTime: 5, bestStars: 1, bestScore: 10, plays: 1 }),
    );
    expect(isUnlocked(1)).toBe(true);
    expect(isUnlocked(2)).toBe(false);
  });

  it('totalStars sums best stars', () => {
    expect(totalStars()).toBe(0);
    store.set(
      'clockworktide:best:' + LEVELS[0].id,
      JSON.stringify({ levelId: LEVELS[0].id, bestTime: 5, bestStars: 2, bestScore: 10, plays: 1 }),
    );
    expect(totalStars()).toBe(2);
  });
});
