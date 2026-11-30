// Level progression data: ordered list of levels and unlock rules.
import type { LevelDef } from '../engine';
import { demoLevel } from './demoLevel';
import { loadBest } from './storage';
import { generateLevel } from './generator';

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

export const level5: LevelDef = {
  id: 'level-5',
  name: 'Gear Spiral',
  width: 8,
  height: 6,
  tiles: [
    ['S', '.', '.', '.', '#', '.', '.', 'G'],
    ['.', '#', '.', '.', '#', '.', '.', '.'],
    ['.', '#', '.', '#', '.', '.', '#', '.'],
    ['.', '.', '.', '#', '.', '#', '.', '.'],
    ['.', '.', '#', '.', '.', '#', '.', '.'],
    ['.', '.', '#', '.', '.', '.', '.', '.'],
  ],
  gears: [
    { id: 'g1', x: 2, y: 1, period: 2.0, phase: 0 },
    { id: 'g2', x: 4, y: 3, period: 2.8, phase: 0.2 },
    { id: 'g3', x: 7, y: 2, period: 3.4, phase: 0.5 },
  ],
  tideGates: [
    { id: 't1', x: 5, y: 0, period: 3.2, openFraction: 0.5 },
  ],
  countdown: 45,
  parTime: 18,
  seed: 5,
};

export const level6: LevelDef = {
  id: 'level-6',
  name: 'Twin Tides',
  width: 9,
  height: 6,
  tiles: [
    ['S', '.', '.', '#', '.', '.', '.', '.', 'G'],
    ['.', '.', '.', '#', '.', '#', '.', '.', '.'],
    ['.', '#', '.', '.', '.', '#', '.', '#', '.'],
    ['.', '#', '.', '.', '.', '.', '.', '#', '.'],
    ['.', '.', '.', '.', '#', '.', '.', '.', '.'],
    ['.', '.', '.', '.', '#', '.', '.', '.', '.'],
  ],
  gears: [
    { id: 'g1', x: 2, y: 1, period: 2.3, phase: 0 },
    { id: 'g2', x: 4, y: 2, period: 3.0, phase: 0.4 },
  ],
  tideGates: [
    { id: 't1', x: 4, y: 0, period: 3.0, openFraction: 0.5 },
    { id: 't2', x: 6, y: 3, period: 4.0, openFraction: 0.6 },
  ],
  countdown: 45,
  parTime: 20,
  seed: 6,
};

export const level7: LevelDef = {
  id: 'level-7',
  name: 'Gear Gauntlet',
  width: 9,
  height: 7,
  tiles: [
    ['S', '.', '.', '.', '#', '.', '.', '.', 'G'],
    ['.', '#', '.', '.', '#', '.', '#', '.', '.'],
    ['.', '#', '.', '#', '.', '.', '#', '.', '.'],
    ['.', '.', '.', '#', '.', '#', '.', '.', '.'],
    ['.', '.', '#', '.', '.', '#', '.', '#', '.'],
    ['.', '.', '#', '.', '.', '.', '.', '#', '.'],
    ['.', '.', '.', '.', '.', '.', '.', '.', '.'],
  ],
  gears: [
    { id: 'g1', x: 2, y: 1, period: 2.1, phase: 0 },
    { id: 'g2', x: 4, y: 3, period: 2.6, phase: 0.3 },
    { id: 'g3', x: 6, y: 4, period: 3.2, phase: 0.6 },
  ],
  tideGates: [
    { id: 't1', x: 5, y: 0, period: 3.4, openFraction: 0.5 },
    { id: 't2', x: 7, y: 1, period: 2.8, openFraction: 0.4 },
  ],
  countdown: 50,
  parTime: 22,
  seed: 7,
};

export const level8: LevelDef = {
  id: 'level-8',
  name: 'Master Clockwork',
  width: 10,
  height: 7,
  tiles: [
    ['S', '.', '.', '#', '.', '.', '.', '.', '.', 'G'],
    ['.', '.', '.', '#', '.', '#', '.', '#', '.', '.'],
    ['.', '#', '.', '.', '.', '#', '.', '#', '.', '.'],
    ['.', '#', '.', '.', '#', '.', '.', '.', '.', '.'],
    ['.', '.', '.', '.', '#', '.', '#', '.', '#', '.'],
    ['.', '.', '.', '.', '.', '.', '#', '.', '#', '.'],
    ['.', '.', '.', '.', '.', '.', '.', '.', '.', '.'],
  ],
  gears: [
    { id: 'g1', x: 2, y: 1, period: 2.0, phase: 0 },
    { id: 'g2', x: 4, y: 2, period: 2.7, phase: 0.2 },
    { id: 'g3', x: 7, y: 4, period: 3.1, phase: 0.5 },
  ],
  tideGates: [
    { id: 't1', x: 4, y: 0, period: 3.0, openFraction: 0.5 },
    { id: 't2', x: 8, y: 2, period: 3.8, openFraction: 0.6 },
  ],
  countdown: 55,
  parTime: 24,
  seed: 8,
};

const generatedLevels: LevelDef[] = [101, 102, 103].map((seed) => generateLevel(seed));

export const LEVELS: LevelDef[] = [demoLevel, level2, level3, level4, level5, level6, level7, level8, ...generatedLevels];
