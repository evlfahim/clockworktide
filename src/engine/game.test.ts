import { describe, it, expect } from 'vitest';
import {
  createGame,
  step,
  gearPhase,
  isGearActive,
  tideFraction,
  isGateOpen,
  remainingTime,
  type LevelDef,
} from './index';

const base: LevelDef = {
  id: 't',
  name: 'T',
  width: 3,
  height: 1,
  tiles: [['S', '.', 'G']],
  gears: [],
  tideGates: [],
  countdown: 10,
  parTime: 5,
};

describe('gear phase', () => {
  it('wraps phase in [0,1)', () => {
    expect(gearPhase({ id: 'g', x: 0, y: 0, period: 2, phase: 0.75 }, 1.5)).toBeCloseTo(0.5);
    expect(isGearActive({ id: 'g', x: 0, y: 0, period: 2 }, 0.5)).toBe(true);
    expect(isGearActive({ id: 'g', x: 0, y: 0, period: 2 }, 1.5)).toBe(false);
  });
});

describe('tide cycle', () => {
  it('gate open fraction', () => {
    const gate = { id: 't', x: 1, y: 0, period: 4, openFraction: 0.25 };
    expect(isGateOpen(gate, 0)).toBe(true);
    expect(isGateOpen(gate, 1.5)).toBe(false);
    expect(tideFraction(gate, 4)).toBeCloseTo(0);
  });
});

describe('movement and win/lose', () => {
  it('moves to goal and wins', () => {
    let s = createGame(base);
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.player).toEqual({ x: 1, y: 0 });
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.status).toBe('won');
  });
  it('loses on countdown', () => {
    let s = createGame(base);
    s = step(s, { type: 'tick', dt: 11 });
    expect(s.status).toBe('lost');
    expect(remainingTime(s)).toBe(0);
  });
  it('blocks on inactive gear', () => {
    const lvl: LevelDef = { ...base, gears: [{ id: 'g', x: 1, y: 0, period: 2 }] };
    let s = createGame(lvl);
    s = step(s, { type: 'tick', dt: 1.5 }); // gear phase 0.75 -> inactive
    const before = s.player;
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.player).toEqual(before);
  });
});
