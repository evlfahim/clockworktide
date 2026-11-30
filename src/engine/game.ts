// ClockworkTide deterministic engine: grid state, gear phase, tide cycle, movement, win/lose.
// Pure functions, no DOM.

import { assertValidLevel, type LevelDef, type GearDef, type TideGateDef } from './level';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type GameStatus = 'playing' | 'won' | 'lost';

export interface PlayerPos { x: number; y: number }

export interface GameState {
  level: LevelDef;
  player: PlayerPos;
  /** Seconds elapsed since game start. */
  elapsed: number;
  /** Number of successful moves. */
  moves: number;
  status: GameStatus;
  /** Timestamp (elapsed) when the game ended, if any. */
  endedAt: number | null;
}

export type GameInput =
  | { type: 'tick'; dt: number }
  | { type: 'move'; dir: Direction };

const DIRS: Record<Direction, { dx: number; dy: number }> = {
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

/** Fraction of the gear's rotation cycle elapsed at time t, in [0, 1). */
export function gearPhase(gear: GearDef, t: number): number {
  const p = ((gear.phase ?? 0) + t / gear.period) % 1;
  return p < 0 ? p + 1 : p;
}

/** A gear is "in phase" (active) during the first half of its cycle. */
export function isGearActive(gear: GearDef, t: number): boolean {
  return gearPhase(gear, t) < 0.5;
}

/** Fraction of the tide cycle elapsed at time t, in [0, 1). */
export function tideFraction(gate: TideGateDef, t: number): number {
  const p = ((gate.phase ?? 0) + t / gate.period) % 1;
  return p < 0 ? p + 1 : p;
}

/** A tide gate is open during the first openFraction of its cycle. */
export function isGateOpen(gate: TideGateDef, t: number): boolean {
  return tideFraction(gate, t) < (gate.openFraction ?? 0.5);
}

export function findStart(level: LevelDef): PlayerPos {
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (level.tiles[y][x] === 'S') return { x, y };
    }
  }
  throw new Error('Level has no start tile');
}

export function findGoal(level: LevelDef): PlayerPos {
  for (let y = 0; y < level.height; y++) {
    for (let x = 0; x < level.width; x++) {
      if (level.tiles[y][x] === 'G') return { x, y };
    }
  }
  throw new Error('Level has no goal tile');
}

export function createGame(level: LevelDef): GameState {
  const lvl = assertValidLevel(level);
  return {
    level: lvl,
    player: findStart(lvl),
    elapsed: 0,
    moves: 0,
    status: 'playing',
    endedAt: null,
  };
}

function gearAt(level: LevelDef, x: number, y: number): GearDef | undefined {
  return level.gears.find((g) => g.x === x && g.y === y);
}

function gateAt(level: LevelDef, x: number, y: number): TideGateDef | undefined {
  return level.tideGates.find((g) => g.x === x && g.y === y);
}

export function tileAt(level: LevelDef, x: number, y: number): string | undefined {
  if (x < 0 || y < 0 || x >= level.width || y >= level.height) return undefined;
  return level.tiles[y][x];
}

/** Why a move to (x, y) is blocked, or null if it is allowed. */
export function blockedReason(state: GameState, x: number, y: number): string | null {
  const { level } = state;
  const tile = tileAt(level, x, y);
  if (tile === undefined) return 'out of bounds';
  if (tile === '#') return 'wall';
  const gear = gearAt(level, x, y);
  if (gear && !isGearActive(gear, state.elapsed)) return 'gear inactive';
  const gate = gateAt(level, x, y);
  if (gate && !isGateOpen(gate, state.elapsed)) return 'tide gate closed';
  return null;
}

export function canMoveTo(state: GameState, x: number, y: number): boolean {
  return blockedReason(state, x, y) === null;
}

function checkEnd(state: GameState): GameState {
  if (state.status !== 'playing') return state;
  const goal = findGoal(state.level);
  if (state.player.x === goal.x && state.player.y === goal.y) {
    return { ...state, status: 'won', endedAt: state.elapsed };
  }
  if (state.elapsed >= state.level.countdown) {
    return { ...state, status: 'lost', endedAt: state.elapsed };
  }
  return state;
}

export function step(state: GameState, input: GameInput): GameState {
  if (state.status !== 'playing') return state;
  if (input.type === 'tick') {
    if (!Number.isFinite(input.dt) || input.dt < 0) return state;
    const next = { ...state, elapsed: state.elapsed + input.dt };
    return checkEnd(next);
  }
  if (input.type === 'move') {
    const d = DIRS[input.dir];
    if (!d) return state;
    const nx = state.player.x + d.dx;
    const ny = state.player.y + d.dy;
    if (!canMoveTo(state, nx, ny)) return state;
    const next = { ...state, player: { x: nx, y: ny }, moves: state.moves + 1 };
    return checkEnd(next);
  }
  return state;
}

export function isWin(state: GameState): boolean {
  return state.status === 'won';
}

export function isLost(state: GameState): boolean {
  return state.status === 'lost';
}

export function remainingTime(state: GameState): number {
  return Math.max(0, state.level.countdown - state.elapsed);
}
