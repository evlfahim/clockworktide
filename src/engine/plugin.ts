// ClockworkTide plugin API: framework-free entry point for hosts.
// Exposes createGame, step, and render hooks so any host (Electron, Obsidian,
// VS Code webview, plain web) can embed the engine.

import {
  createGame as engineCreateGame,
  step as engineStep,
  isWin,
  isLost,
  remainingTime,
  type GameState,
  type GameInput,
  type Direction,
} from './game';
import type { LevelDef } from './level';

export {
  createGame as createGameCore,
  step as stepCore,
  isWin,
  isLost,
  remainingTime,
} from './game';
export type { GameState, GameInput, Direction };
export type { LevelDef };

/** Render/lifecycle hooks a host can attach to a plugin instance. */
export interface RenderHooks {
  /** Called after every tick/move with the latest state. */
  onFrame?(state: GameState): void;
  /** Called when status changes (playing -> won/lost). */
  onStatusChange?(state: GameState, prev: GameState['status']): void;
  onWin?(state: GameState): void;
  onLose?(state: GameState): void;
  onMove?(state: GameState, dir: Direction): void;
}

export interface PluginGame {
  /** Current immutable-ish state (do not mutate; use methods). */
  readonly state: GameState;
  /** Advance time by dt seconds. */
  tick(dt: number): GameState;
  /** Attempt a move in a direction. */
  move(dir: Direction): GameState;
  /** Reset to the initial state for the same level. */
  reset(): GameState;
  /** True while the game is still playing. */
  isPlaying(): boolean;
  /** True when the player reached the goal. */
  isWon(): boolean;
  /** True when the countdown expired. */
  isLost(): boolean;
  /** Seconds remaining on the countdown. */
  remaining(): number;
  /** Detach hooks (host teardown). */
  dispose(): void;
}

/**
 * Create a plugin-wrapped game. Hooks are optional; the plugin never touches
 * the DOM. Hosts drive tick() from their own rAF/interval loop.
 */
export function createPlugin(level: LevelDef, hooks: RenderHooks = {}): PluginGame {
  let state = engineCreateGame(level);
  let active = true;

  const emit = (hook: keyof RenderHooks, ...args: unknown[]) => {
    if (!active) return;
    const fn = hooks[hook] as ((...a: unknown[]) => void) | undefined;
    if (fn) fn(...args);
  };

  const apply = (next: GameState, prev: GameState, dir?: Direction) => {
    const statusChanged = next.status !== prev.status;
    const moved = next.moves > prev.moves;
    state = next;
    if (statusChanged) {
      emit('onStatusChange', state, prev.status);
      if (next.status === 'won') emit('onWin', state);
      if (next.status === 'lost') emit('onLose', state);
    }
    if (moved && dir) emit('onMove', state, dir);
    emit('onFrame', state);
    return state;
  };

  return {
    get state() {
      return state;
    },
    tick(dt: number) {
      const prev = state;
      return apply(engineStep(state, { type: 'tick', dt }), prev);
    },
    move(dir: Direction) {
      const prev = state;
      return apply(engineStep(state, { type: 'move', dir }), prev, dir);
    },
    reset() {
      state = engineCreateGame(level);
      emit('onFrame', state);
      return state;
    },
    isPlaying() {
      return state.status === 'playing';
    },
    isWon() {
      return isWin(state);
    },
    isLost() {
      return isLost(state);
    },
    remaining() {
      return remainingTime(state);
    },
    dispose() {
      active = false;
    },
  };
}

/** Convenience: create a raw game and step it once. */
export function createGame(level: LevelDef): GameState {
  return engineCreateGame(level);
}

export function step(state: GameState, input: GameInput): GameState {
  return engineStep(state, input);
}
