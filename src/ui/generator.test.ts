import { describe, it, expect } from 'vitest';
import { validateLevel } from '../engine';
import { generateLevel, mulberry32 } from './generator';

describe('generator', () => {
  it('is deterministic for the same seed', () => {
    expect(generateLevel(42)).toEqual(generateLevel(42));
  });

  it('produces different levels for different seeds', () => {
    expect(generateLevel(1).tiles).not.toEqual(generateLevel(2).tiles);
  });

  it('mulberry32 is deterministic and in [0,1)', () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    for (let i = 0; i < 100; i++) {
      const v = a();
      expect(v).toBe(b());
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });

  it('generated levels validate', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const lvl = generateLevel(seed);
      const r = validateLevel(lvl);
      expect(r.errors).toEqual([]);
    }
  });
});
