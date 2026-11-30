import { describe, it, expect } from 'vitest';
import {
  createGame, step, gearPhase, isGearActive, tideFraction, isGateOpen,
  remainingTime, isWin, isLost, blockedReason, canMoveTo, findStart, findGoal,
  type LevelDef,
} from './index';

const base: LevelDef = {
  id: 't', name: 'T', width: 3, height: 1,
  tiles: [['S', '.', 'G']], gears: [], tideGates: [], countdown: 10, parTime: 5,
};

describe('gear phase edge cases', () => {
  it('handles negative time via phase wrap', () => {
    expect(gearPhase({ id: 'g', x: 0, y: 0, period: 2, phase: 0.25 }, -0.5)).toBeCloseTo(0.0);
  });
  it('phase exactly 0.5 is inactive (boundary)', () => {
    expect(isGearActive({ id: 'g', x: 0, y: 0, period: 2 }, 1)).toBe(false);
    expect(isGearActive({ id: 'g', x: 0, y: 0, period: 2 }, 0.999)).toBe(true);
  });
  it('multiple full cycles wrap correctly', () => {
    expect(gearPhase({ id: 'g', x: 0, y: 0, period: 1, phase: 0.1 }, 7.3)).toBeCloseTo(0.4);
  });
  it('defaults phase to 0', () => {
    expect(gearPhase({ id: 'g', x: 0, y: 0, period: 4 }, 1)).toBeCloseTo(0.25);
  });
});

describe('tide cycle edge cases', () => {
  it('openFraction boundary: exactly openFraction is closed', () => {
    const gate = { id: 't', x: 1, y: 0, period: 4, openFraction: 0.5 };
    expect(isGateOpen(gate, 2)).toBe(false);
    expect(isGateOpen(gate, 1.999)).toBe(true);
  });
  it('defaults openFraction to 0.5', () => {
    const gate = { id: 't', x: 1, y: 0, period: 2 };
    expect(isGateOpen(gate, 0.5)).toBe(true);
    expect(isGateOpen(gate, 1.5)).toBe(false);
  });
  it('full-cycle wrap', () => {
    const gate = { id: 't', x: 1, y: 0, period: 3, phase: 0.5 };
    expect(tideFraction(gate, 3)).toBeCloseTo(0.5);
  });
  it('openFraction 1.0 means always open', () => {
    const gate = { id: 't', x: 1, y: 0, period: 2, openFraction: 1 };
    expect(isGateOpen(gate, 0)).toBe(true);
    expect(isGateOpen(gate, 1.999)).toBe(true);
  });
});

describe('movement edge cases', () => {
  it('blocks at wall', () => {
    const lvl: LevelDef = { ...base, tiles: [['S', '#', 'G']] };
    let s = createGame(lvl);
    expect(blockedReason(s, 1, 0)).toBe('wall');
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.player).toEqual({ x: 0, y: 0 });
    expect(s.moves).toBe(0);
  });
  it('blocks out of bounds', () => {
    let s = createGame(base);
    expect(blockedReason(s, -1, 0)).toBe('out of bounds');
    s = step(s, { type: 'move', dir: 'left' });
    expect(s.player).toEqual({ x: 0, y: 0 });
  });
  it('blocks on closed tide gate', () => {
    const lvl: LevelDef = { ...base, tideGates: [{ id: 't', x: 1, y: 0, period: 2, openFraction: 0.25 }] };
    let s = createGame(lvl);
    s = step(s, { type: 'tick', dt: 1.5 }); // fraction 0.75 -> closed
    expect(blockedReason(s, 1, 0)).toBe('tide gate closed');
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.player).toEqual({ x: 0, y: 0 });
  });
  it('allows move through open gate', () => {
    const lvl: LevelDef = { ...base, tideGates: [{ id: 't', x: 1, y: 0, period: 2, openFraction: 0.75 }] };
    let s = createGame(lvl);
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.player).toEqual({ x: 1, y: 0 });
  });
  it('counts moves only on successful moves', () => {
    let s = createGame(base);
    s = step(s, { type: 'move', dir: 'left' });
    expect(s.moves).toBe(0);
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.moves).toBe(1);
  });
  it('ignores invalid direction', () => {
    let s = createGame(base);
    // @ts-expect-error testing runtime robustness
    s = step(s, { type: 'move', dir: 'diagonal' });
    expect(s.player).toEqual({ x: 0, y: 0 });
  });
});

describe('win/lose edge cases', () => {
  it('wins immediately when start equals goal', () => {
    const lvl: LevelDef = { ...base, width: 1, height: 1, tiles: [['S']] };
    // need goal; use 1x1 with S and G impossible (exactly one each) -> use 2x1
    const lvl2: LevelDef = { ...base, width: 2, height: 1, tiles: [['S', 'G']] };
    let s = createGame(lvl2);
    expect(s.status).toBe('playing');
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.status).toBe('won');
    expect(s.endedAt).toBe(0);
    expect(isWin(s)).toBe(true);
    expect(isLost(s)).toBe(false);
  });
  it('loses exactly at countdown boundary', () => {
    let s = createGame(base);
    s = step(s, { type: 'tick', dt: 10 });
    expect(s.status).toBe('lost');
    expect(s.endedAt).toBe(10);
  });
  it('win takes precedence over countdown at same tick', () => {
    const lvl: LevelDef = { ...base, countdown: 1, tiles: [['S', 'G']], width: 2 };
    let s = createGame(lvl);
    s = step(s, { type: 'tick', dt: 0.5 });
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.status).toBe('won');
  });
  it('is a no-op after game ends', () => {
    let s = createGame(base);
    s = step(s, { type: 'tick', dt: 11 });
    const frozen = s;
    s = step(s, { type: 'move', dir: 'right' });
    s = step(s, { type: 'tick', dt: 1 });
    expect(s).toBe(frozen);
  });
  it('rejects negative or non-finite dt', () => {
    let s = createGame(base);
    const before = s;
    s = step(s, { type: 'tick', dt: -1 });
    expect(s).toBe(before);
    s = step(s, { type: 'tick', dt: NaN });
    expect(s).toBe(before);
    s = step(s, { type: 'tick', dt: Infinity });
    expect(s).toBe(before);
  });
  it('remainingTime clamps at zero', () => {
    let s = createGame(base);
    s = step(s, { type: 'tick', dt: 15 });
    expect(remainingTime(s)).toBe(0);
  });
  it('findStart/findGoal throw on missing tiles', () => {
    const lvl = { ...base, tiles: [['.', '.', '.']] };
    expect(() => findStart(lvl)).toThrow();
    expect(() => findGoal(lvl)).toThrow();
  });
  it('canMoveTo reflects blockedReason', () => {
    const lvl: LevelDef = { ...base, gears: [{ id: 'g', x: 1, y: 0, period: 2 }] };
    let s = createGame(lvl);
    expect(canMoveTo(s, 1, 0)).toBe(true);
    s = step(s, { type: 'tick', dt: 1.5 });
    expect(canMoveTo(s, 1, 0)).toBe(false);
  });
});
