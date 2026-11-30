import { describe, it, expect } from 'vitest';
import { createGame, ENGINE_VERSION, type LevelDef } from './index';

const level: LevelDef = {
  id: 'smoke',
  name: 'Smoke',
  width: 2,
  height: 1,
  tiles: [['S', 'G']],
  gears: [],
  tideGates: [],
  countdown: 10,
  parTime: 5,
};

describe('engine smoke test', () => {
  it('creates a game with the engine version', () => {
    const game = createGame(level);
    expect(game.level.id).toBe('smoke');
    expect(game.status).toBe('playing');
    expect(ENGINE_VERSION).toBeDefined();
  });
});
