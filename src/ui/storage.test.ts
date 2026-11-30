import { describe, it, expect, beforeEach, beforeAll } from 'vitest';

// Minimal in-memory localStorage stub (node env has none).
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
import { createGame, type LevelDef } from '../engine';
import { loadBest, saveBest, clearBest } from './storage';

const level: LevelDef = {
  id: 'test-1',
  name: 'T',
  width: 3,
  height: 1,
  tiles: [['S', '.', 'G']],
  gears: [],
  tideGates: [],
  countdown: 10,
  parTime: 5,
  seed: 1,
};

function freshState() {
  return createGame(level);
}

beforeEach(() => {
  store.clear();
});

describe('storage', () => {
  it('returns null when no record exists', () => {
    expect(loadBest('test-1')).toBeNull();
  });

  it('saves a record on win and loads it back', () => {
    let s = freshState();
    s = { ...s, status: 'won', elapsed: 4.2, moves: 2 };
    const rec = saveBest(s);
    expect(rec).not.toBeNull();
    expect(rec!.bestTime).toBe(4.2);
    expect(loadBest('test-1')!.plays).toBe(1);
  });

  it('keeps the best time across multiple wins', () => {
    let s = freshState();
    s = { ...s, status: 'won', elapsed: 6, moves: 2 };
    saveBest(s);
    s = { ...freshState(), status: 'won', elapsed: 3, moves: 2 };
    const rec = saveBest(s);
    expect(rec!.bestTime).toBe(3);
    expect(rec!.plays).toBe(2);
  });

  it('does not save when not won', () => {
    expect(saveBest(freshState())).toBeNull();
    expect(loadBest('test-1')).toBeNull();
  });

  it('clearBest removes the record', () => {
    const s = { ...freshState(), status: 'won' as const, elapsed: 2, moves: 2 };
    saveBest(s);
    clearBest('test-1');
    expect(loadBest('test-1')).toBeNull();
  });
});
