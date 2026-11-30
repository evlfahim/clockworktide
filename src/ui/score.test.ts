import { describe, it, expect } from 'vitest';
import { createGame, step, type LevelDef } from '../engine';
import { computeScore, parMoves } from './score';

const lvl: LevelDef = {
  id: 's',
  name: 'S',
  width: 3,
  height: 1,
  tiles: [['S', '.', 'G']],
  gears: [],
  tideGates: [],
  countdown: 10,
  parTime: 5,
};

describe('score', () => {
  it('computes par moves and stars on win', () => {
    let s = createGame(lvl);
    expect(parMoves(s)).toBe(2);
    s = step(s, { type: 'move', dir: 'right' });
    s = step(s, { type: 'move', dir: 'right' });
    const sc = computeScore(s);
    expect(s.status).toBe('won');
    expect(sc.stars).toBe(3);
    expect(sc.total).toBeGreaterThan(0);
  });
  it('zero stars and no bonus when lost', () => {
    let s = createGame(lvl);
    s = step(s, { type: 'tick', dt: 11 });
    const sc = computeScore(s);
    expect(sc.stars).toBe(0);
    expect(sc.total).toBe(0);
  });
});
