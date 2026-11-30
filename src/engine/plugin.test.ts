import { describe, it, expect, vi } from 'vitest';
import { createPlugin, createGame, step, ENGINE_VERSION } from './index';
import type { LevelDef } from './level';

const level: LevelDef = {
  id: 'p1',
  name: 'Plugin Test',
  width: 3,
  height: 1,
  tiles: [['S', '.', 'G']],
  gears: [],
  tideGates: [],
  countdown: 10,
  parTime: 5,
};

describe('plugin API', () => {
  it('createGame/step work as raw functions', () => {
    let s = createGame(level);
    s = step(s, { type: 'move', dir: 'right' });
    expect(s.player).toEqual({ x: 1, y: 0 });
  });

  it('createPlugin ticks and moves with hooks', () => {
    const onFrame = vi.fn();
    const onMove = vi.fn();
    const onWin = vi.fn();
    const game = createPlugin(level, { onFrame, onMove, onWin });
    game.tick(1);
    game.move('right');
    expect(onFrame).toHaveBeenCalled();
    expect(onMove).toHaveBeenCalledTimes(1);
    game.move('right');
    expect(onWin).toHaveBeenCalledTimes(1);
    expect(game.isWon()).toBe(true);
    expect(game.remaining()).toBeGreaterThanOrEqual(0);
  });

  it('reset restores initial state', () => {
    const game = createPlugin(level);
    game.tick(2);
    game.move('right');
    game.reset();
    expect(game.state.elapsed).toBe(0);
    expect(game.state.player).toEqual({ x: 0, y: 0 });
    expect(game.isPlaying()).toBe(true);
  });

  it('dispose stops hooks', () => {
    const onFrame = vi.fn();
    const game = createPlugin(level, { onFrame });
    game.dispose();
    game.tick(1);
    expect(onFrame).not.toHaveBeenCalled();
  });

  it('exposes engine version', () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+$/);
  });
});
