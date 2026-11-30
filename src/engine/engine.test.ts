import { describe, it, expect } from 'vitest';
import { createGame, ENGINE_VERSION } from './index';

describe('engine smoke test', () => {
  it('creates a game with the engine version', () => {
    const game = createGame();
    expect(game.version).toBe(ENGINE_VERSION);
    expect(game.status).toBe('ready');
  });
});
