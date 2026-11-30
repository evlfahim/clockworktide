// Level progression data: ordered list of levels and unlock rules.
import type { LevelDef } from '../engine';
import { demoLevel } from './demoLevel';
import { loadBest } from './storage';

export const level2: LevelDef = {
  id: 'level-2',
  name: 'Gear Maze',
  width: 7,
  height: 5,
  tiles: [
    ['S', '.', '.', '#', '.', '.', 'G'],
    ['.', '.', '.', '#', '.', '.', '.'],
    ['.', '#', '.', '.', '.', '#', '.'],
    ['.', '#', '.', '.', '.', '#', '.'],
    ['.', '.', '.', '.', '.', '.', '.'],
  ],
  gears: [
    { id: 'g1', x: 2, y: 1, period: 2.5, phase: 0 },
    { id: 'g2', x: 4, y: 2, period: 3.1, phase: 0.4 },
  ],
  tideGates: [
    { id: 't1', x: 5, y: 0, period: 3, openFraction: 0.5 },
  ],
  countdown: 30,
  parTime: 12,
  seed: 2,
};

export const level3: LevelDef = {
  id: 'level-3',
  name: 'Tide Gate',
  width: 8,
  height: 5,
  tiles: [
    ['S', '.', '.', '.', '.', '.', '.', 'G'],
    ['.', '#', '#', '.', '#', '#', '.', '.'],
    ['.', '.', '.', '.', '.', '.', '.', '.'],
    ['.', '#', '#', '.', '#', '#', '.', '.'],
    ['.', '.', '.', '.', '.', '.', '.', '.'],
  ],
  gears: [
    { id: 'g1', x: 3, y: 1, period: 2.2, phase: 0 },
  ],
  tideGates: [
    { id: 't1', x: 4, y: 0, period: 3.5, openFraction: 0.5 },
  ],
  countdown: 35,
  parTime: 14,
  seed: 3,
};

export const level4: LevelDef = {
  id: 'level-4',
  name: 'Clockwork Depths',
  width: 9,
  height: 6,
  tiles: [
    ['S', '.', '.', '#', '.', '.', '.', '.', 'G'],
    ['.', '.', '.', '#', '.', '.', '.', '.', '.'],
    ['.', '#', '.', '.', '.', '#', '.', '.', '.'],
    ['.', '#', '.', '.', '.', '#', '.', '.', '.'],
    ['.', '.', '.', '.', '.', '.', '.', '.', '.'],
    ['.', '.', '.', '.', '.', '.', '.', '.', '.'],
  ],
  gears: [
    { id: 'g1', x: 2, y: 1, period: 2.2, phase: 0 },
    { id: 'g2', x: 5, y: 1, period: 3.0, phase: 0.3 },
  ],
  tideGates: [
    { id: 't1', x: 6, y: 0, period: 4, openFraction: 0.6 },
  ],
  countdown: 40,
  parTime: 16,
  seed: 4,
};

export const LEVELS: LevelDef[] = [demoLevel, level2, level3, level4];

export function getLevel(index: number): LevelDef {
  const lvl = LEVELS[index];
  if (!lvl) throw new Error(`Unknown level index ${index}`);
  return lvl;
}

/** A level is unlocked when the previous level has been won at least once. */
export function isUnlocked(index: number): boolean {
  if (index < 0) return false;
  if (index === 0) return true;
  const prev = LEVELS[index - 1];
  const best = loadBest(prev.id);
  return !!best && best.bestStars > 0;
}

export function totalStars(): number {
  return LEVELS.reduce((sum, lvl) => sum + (loadBest(lvl.id)?.bestStars ?? 0), 0);
}
