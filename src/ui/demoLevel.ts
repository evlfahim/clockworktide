import type { LevelDef } from '../engine';

export const demoLevel: LevelDef = {
  id: 'demo-1',
  name: 'First Tide',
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
    { id: 'g1', x: 2, y: 1, period: 2.4, phase: 0 },
    { id: 'g2', x: 4, y: 3, period: 3.2, phase: 0.25 },
  ],
  tideGates: [
    { id: 't1', x: 5, y: 1, period: 4, openFraction: 0.5 },
  ],
  countdown: 30,
  parTime: 12,
  seed: 1,
};
