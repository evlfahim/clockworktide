// ClockworkTide level JSON schema and validation.
// Pure functions, no DOM.

export type TileChar = '.' | '#' | 'S' | 'G';

export interface GearDef {
  id: string;
  x: number;
  y: number;
  /** Seconds per full rotation. Must be > 0. */
  period: number;
  /** Initial phase in [0, 1). Defaults to 0. */
  phase?: number;
}

export interface TideGateDef {
  id: string;
  x: number;
  y: number;
  /** Seconds per full tide cycle. Must be > 0. */
  period: number;
  /** Initial phase in [0, 1). Defaults to 0. */
  phase?: number;
  /** Fraction of the cycle the gate is open (0, 1]. Defaults to 0.5. */
  openFraction?: number;
}

export interface LevelDef {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Row-major grid of tile chars; must match width/height. */
  tiles: string[][];
  gears: GearDef[];
  tideGates: TideGateDef[];
  /** Seconds allowed before the level fails. Must be > 0. */
  countdown: number;
  /** Par time in seconds for scoring. Must be > 0. */
  parTime: number;
  /** Optional seed for the generator / determinism. */
  seed?: number;
}

export type ValidationResult =
  | { ok: true; errors: [] }
  | { ok: false; errors: string[] };

const VALID_TILES = new Set(['.', '#', 'S', 'G']);

function isFiniteNumber(n: unknown): n is number {
  return typeof n === 'number' && Number.isFinite(n);
}

function validateGear(g: unknown, index: number, errors: string[]): void {
  const where = `gears[${index}]`;
  if (typeof g !== 'object' || g === null) {
    errors.push(`${where}: must be an object`);
    return;
  }
  const gear = g as Record<string, unknown>;
  if (typeof gear.id !== 'string' || gear.id.length === 0)
    errors.push(`${where}.id: required non-empty string`);
  if (!Number.isInteger(gear.x) || (gear.x as number) < 0)
    errors.push(`${where}.x: required non-negative integer`);
  if (!Number.isInteger(gear.y) || (gear.y as number) < 0)
    errors.push(`${where}.y: required non-negative integer`);
  if (!isFiniteNumber(gear.period) || (gear.period as number) <= 0)
    errors.push(`${where}.period: required number > 0`);
  if (
    gear.phase !== undefined &&
    (!isFiniteNumber(gear.phase) || (gear.phase as number) < 0 || (gear.phase as number) >= 1)
  ) {
    errors.push(`${where}.phase: must be in [0, 1)`);
  }
}

function validateTideGate(g: unknown, index: number, errors: string[]): void {
  const where = `tideGates[${index}]`;
  if (typeof g !== 'object' || g === null) {
    errors.push(`${where}: must be an object`);
    return;
  }
  const gate = g as Record<string, unknown>;
  if (typeof gate.id !== 'string' || gate.id.length === 0)
    errors.push(`${where}.id: required non-empty string`);
  if (!Number.isInteger(gate.x) || (gate.x as number) < 0)
    errors.push(`${where}.x: required non-negative integer`);
  if (!Number.isInteger(gate.y) || (gate.y as number) < 0)
    errors.push(`${where}.y: required non-negative integer`);
  if (!isFiniteNumber(gate.period) || (gate.period as number) <= 0)
    errors.push(`${where}.period: required number > 0`);
  if (
    gate.phase !== undefined &&
    (!isFiniteNumber(gate.phase) || (gate.phase as number) < 0 || (gate.phase as number) >= 1)
  ) {
    errors.push(`${where}.phase: must be in [0, 1)`);
  }
  if (
    gate.openFraction !== undefined &&
    (!isFiniteNumber(gate.openFraction) ||
      (gate.openFraction as number) <= 0 ||
      (gate.openFraction as number) > 1)
  ) {
    errors.push(`${where}.openFraction: must be in (0, 1]`);
  }
}

export function validateLevel(input: unknown): ValidationResult {
  const errors: string[] = [];
  if (typeof input !== 'object' || input === null) {
    return { ok: false, errors: ['level: must be an object'] };
  }
  const lvl = input as Record<string, unknown>;

  if (typeof lvl.id !== 'string' || lvl.id.length === 0)
    errors.push('id: required non-empty string');
  if (typeof lvl.name !== 'string' || lvl.name.length === 0)
    errors.push('name: required non-empty string');

  if (!Number.isInteger(lvl.width) || (lvl.width as number) < 1)
    errors.push('width: required integer >= 1');
  if (!Number.isInteger(lvl.height) || (lvl.height as number) < 1)
    errors.push('height: required integer >= 1');

  if (!Array.isArray(lvl.tiles)) {
    errors.push('tiles: required array of rows');
  } else {
    const tiles = lvl.tiles as unknown[];
    if (tiles.length !== lvl.height)
      errors.push(`tiles: expected ${lvl.height} rows, got ${tiles.length}`);
    let startCount = 0;
    let goalCount = 0;
    tiles.forEach((row, y) => {
      if (!Array.isArray(row)) {
        errors.push(`tiles[${y}]: must be an array`);
        return;
      }
      if (row.length !== lvl.width)
        errors.push(`tiles[${y}]: expected ${lvl.width} columns, got ${row.length}`);
      row.forEach((cell, x) => {
        if (typeof cell !== 'string' || cell.length !== 1 || !VALID_TILES.has(cell)) {
          errors.push(
            `tiles[${y}][${x}]: invalid tile ${JSON.stringify(cell)} (expected one of . # S G)`,
          );
          return;
        }
        if (cell === 'S') startCount++;
        if (cell === 'G') goalCount++;
      });
    });
    if (startCount !== 1)
      errors.push(`tiles: expected exactly 1 start tile ('S'), got ${startCount}`);
    if (goalCount !== 1) errors.push(`tiles: expected exactly 1 goal tile ('G'), got ${goalCount}`);
  }

  if (!Array.isArray(lvl.gears)) errors.push('gears: required array');
  else lvl.gears.forEach((g, i) => validateGear(g, i, errors));

  if (!Array.isArray(lvl.tideGates)) errors.push('tideGates: required array');
  else lvl.tideGates.forEach((g, i) => validateTideGate(g, i, errors));

  if (!isFiniteNumber(lvl.countdown) || (lvl.countdown as number) <= 0)
    errors.push('countdown: required number > 0');
  if (!isFiniteNumber(lvl.parTime) || (lvl.parTime as number) <= 0)
    errors.push('parTime: required number > 0');
  if (lvl.seed !== undefined && !isFiniteNumber(lvl.seed)) errors.push('seed: must be a number');

  // Cross-field checks (only when basic shape is sound)
  const width = lvl.width as number;
  const height = lvl.height as number;
  const tiles = Array.isArray(lvl.tiles) ? (lvl.tiles as string[][]) : [];
  const inBounds = (x: unknown, y: unknown) =>
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    (x as number) >= 0 &&
    (y as number) >= 0 &&
    (x as number) < width &&
    (y as number) < height;

  const cellAt = (x: number, y: number): string | undefined => tiles[y]?.[x];

  const ids = new Set<string>();
  const checkEntity = (e: Record<string, unknown>, kind: string) => {
    if (typeof e.id === 'string') {
      if (ids.has(e.id)) errors.push(`${kind}: duplicate id "${e.id}"`);
      ids.add(e.id);
    }
    if (!inBounds(e.x, e.y)) {
      errors.push(`${kind} "${e.id ?? '?'}": position (${e.x}, ${e.y}) out of bounds`);
      return;
    }
    const cell = cellAt(e.x as number, e.y as number);
    if (cell === undefined) return;
    if (cell === '#') errors.push(`${kind} "${e.id}": placed on wall tile`);
    if (cell === 'S' || cell === 'G') errors.push(`${kind} "${e.id}": placed on start/goal tile`);
  };

  if (Array.isArray(lvl.gears))
    lvl.gears.forEach((g) => {
      if (typeof g === 'object' && g !== null) checkEntity(g as Record<string, unknown>, 'gear');
    });
  if (Array.isArray(lvl.tideGates))
    lvl.tideGates.forEach((g) => {
      if (typeof g === 'object' && g !== null)
        checkEntity(g as Record<string, unknown>, 'tideGate');
    });

  return errors.length === 0 ? { ok: true, errors: [] } : { ok: false, errors };
}

/** Throws if the level is invalid; otherwise returns it typed. */
export function assertValidLevel(input: unknown): LevelDef {
  const result = validateLevel(input);
  if (!result.ok) throw new Error(`Invalid level: ${result.errors.join('; ')}`);
  return input as LevelDef;
}
