import { describe, it, expect } from 'vitest';
import { validateLevel, assertValidLevel, type LevelDef } from './level';

const valid: LevelDef = {
  id: 'demo-1',
  name: 'Demo',
  width: 3,
  height: 3,
  tiles: [
    ['S', '.', '.'],
    ['.', '.', '.'],
    ['.', '.', 'G'],
  ],
  gears: [{ id: 'g1', x: 1, y: 1, period: 2 }],
  tideGates: [{ id: 't1', x: 2, y: 1, period: 4, openFraction: 0.5 }],
  countdown: 60,
  parTime: 30,
  seed: 42,
};

describe('validateLevel', () => {
  it('accepts a valid level', () => {
    const r = validateLevel(valid);
    expect(r.errors).toEqual([]);
    expect(r.ok).toBe(true);
  });

  it('rejects non-object input', () => {
    expect(validateLevel(null).ok).toBe(false);
    expect(validateLevel('x').ok).toBe(false);
  });

  it('rejects wrong grid dimensions', () => {
    const bad = {
      ...valid,
      tiles: [
        ['S', '.'],
        ['.', 'G'],
      ],
    };
    const r = validateLevel(bad);
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.includes('rows'))).toBe(true);
  });

  it('requires exactly one start and one goal', () => {
    const bad = {
      ...valid,
      tiles: [
        ['S', 'S', '.'],
        ['.', '.', '.'],
        ['.', '.', 'G'],
      ],
    };
    expect(validateLevel(bad).errors.some((e) => e.includes('start'))).toBe(true);
  });

  it('rejects gear out of bounds and on walls', () => {
    const bad = {
      ...valid,
      gears: [
        { id: 'g1', x: 9, y: 9, period: 2 },
        { id: 'g2', x: 0, y: 0, period: 2 },
      ],
    };
    const r = validateLevel(bad);
    expect(r.errors.some((e) => e.includes('out of bounds'))).toBe(true);
    expect(r.errors.some((e) => e.includes('start/goal'))).toBe(true);
  });

  it('rejects duplicate ids and bad periods', () => {
    const bad = {
      ...valid,
      gears: [
        { id: 'g1', x: 1, y: 1, period: 0 },
        { id: 'g1', x: 1, y: 2, period: 2 },
      ],
    };
    const r = validateLevel(bad);
    expect(r.errors.some((e) => e.includes('duplicate'))).toBe(true);
    expect(r.errors.some((e) => e.includes('period'))).toBe(true);
  });

  it('rejects bad tide gate openFraction', () => {
    const bad = { ...valid, tideGates: [{ id: 't1', x: 1, y: 1, period: 4, openFraction: 1.5 }] };
    expect(validateLevel(bad).errors.some((e) => e.includes('openFraction'))).toBe(true);
  });

  it('assertValidLevel throws on invalid and returns typed level', () => {
    expect(() => assertValidLevel({ id: 'x' })).toThrow();
    expect(assertValidLevel(valid).id).toBe('demo-1');
  });
});
