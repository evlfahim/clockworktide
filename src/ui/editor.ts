// Pure level-editor logic: grid painting, entity placement, JSON (de)serialization.
import { validateLevel, type LevelDef, type GearDef, type TideGateDef } from '../engine';

export type EditorTool = 'wall' | 'start' | 'goal' | 'gear' | 'tide' | 'erase';

export const EDITOR_TOOLS: EditorTool[] = ['wall', 'start', 'goal', 'gear', 'tide', 'erase'];

export function createEditorLevel(width = 8, height = 6): LevelDef {
  const tiles: string[][] = [];
  for (let y = 0; y < height; y++) {
    const row: string[] = [];
    for (let x = 0; x < width; x++) row.push('.');
    tiles.push(row);
  }
  tiles[Math.floor(height / 2)][0] = 'S';
  tiles[Math.floor(height / 2)][width - 1] = 'G';
  return {
    id: 'custom-1',
    name: 'Custom Level',
    width,
    height,
    tiles,
    gears: [],
    tideGates: [],
    countdown: 30,
    parTime: 12,
  };
}

function clone(level: LevelDef): LevelDef {
  return {
    ...level,
    tiles: level.tiles.map((r) => [...r]),
    gears: level.gears.map((g) => ({ ...g })),
    tideGates: level.tideGates.map((g) => ({ ...g })),
  };
}

function findEntity(
  level: LevelDef,
  x: number,
  y: number,
): { kind: 'gear' | 'tide'; id: string } | null {
  const g = level.gears.find((g) => g.x === x && g.y === y);
  if (g) return { kind: 'gear', id: g.id };
  const t = level.tideGates.find((t) => t.x === x && t.y === y);
  if (t) return { kind: 'tide', id: t.id };
  return null;
}

function nextId(level: LevelDef, prefix: string): string {
  const existing = new Set([...level.gears.map((g) => g.id), ...level.tideGates.map((g) => g.id)]);
  let i = 1;
  while (existing.has(`${prefix}${i}`)) i++;
  return `${prefix}${i}`;
}

/** Apply a tool at (x, y). Returns a new level (does not mutate). */
export function applyTool(level: LevelDef, x: number, y: number, tool: EditorTool): LevelDef {
  if (x < 0 || y < 0 || x >= level.width || y >= level.height) return level;
  const next = clone(level);
  const cell = next.tiles[y][x];

  if (tool === 'wall') {
    if (cell === 'S' || cell === 'G') return level;
    next.tiles[y][x] = cell === '#' ? '.' : '#';
    // Removing a wall under an entity is fine; wall under entity is invalid, so drop entity if walling.
    if (next.tiles[y][x] === '#') {
      next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
      next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    }
    return next;
  }

  if (tool === 'start') {
    // Remove existing start, place new one.
    for (let yy = 0; yy < next.height; yy++) {
      for (let xx = 0; xx < next.width; xx++) {
        if (next.tiles[yy][xx] === 'S') next.tiles[yy][xx] = '.';
      }
    }
    if (cell === '#' || cell === 'G') return level;
    next.tiles[y][x] = 'S';
    next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
    next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    return next;
  }

  if (tool === 'goal') {
    for (let yy = 0; yy < next.height; yy++) {
      for (let xx = 0; xx < next.width; xx++) {
        if (next.tiles[yy][xx] === 'G') next.tiles[yy][xx] = '.';
      }
    }
    if (cell === '#' || cell === 'S') return level;
    next.tiles[y][x] = 'G';
    next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
    next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    return next;
  }

  if (tool === 'gear') {
    if (cell === '#' || cell === 'S' || cell === 'G') return level;
    next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    const existing = next.gears.find((g) => g.x === x && g.y === y);
    if (existing) {
      // Toggle off
      next.gears = next.gears.filter((g) => g.id !== existing.id);
    } else {
      next.gears.push({ id: nextId(next, 'g'), x, y, period: 2.5, phase: 0 });
    }
    return next;
  }

  if (tool === 'tide') {
    if (cell === '#' || cell === 'S' || cell === 'G') return level;
    next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
    const existing = next.tideGates.find((g) => g.x === x && g.y === y);
    if (existing) {
      next.tideGates = next.tideGates.filter((g) => g.id !== existing.id);
    } else {
      next.tideGates.push({ id: nextId(next, 't'), x, y, period: 4, phase: 0, openFraction: 0.5 });
    }
    return next;
  }

  if (tool === 'erase') {
    const ent = findEntity(next, x, y);
    if (ent) {
      if (ent.kind === 'gear') next.gears = next.gears.filter((g) => g.id !== ent.id);
      else next.tideGates = next.tideGates.filter((g) => g.id !== ent.id);
      return next;
    }
    if (cell === '#') next.tiles[y][x] = '.';
    return next;
  }

  return level;
}

export function updateGear(level: LevelDef, id: string, patch: Partial<GearDef>): LevelDef {
  const next = clone(level);
  next.gears = next.gears.map((g) =>
    g.id === id ? { ...g, ...patch, id: g.id, x: g.x, y: g.y } : g,
  );
  return next;
}

export function updateTideGate(level: LevelDef, id: string, patch: Partial<TideGateDef>): LevelDef {
  const next = clone(level);
  next.tideGates = next.tideGates.map((g) =>
    g.id === id ? { ...g, ...patch, id: g.id, x: g.x, y: g.y } : g,
  );
  return next;
}

export function serializeLevel(level: LevelDef): string {
  return JSON.stringify(level, null, 2);
}

export function parseLevel(
  json: string,
): { ok: true; level: LevelDef } | { ok: false; errors: string[] } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch (e) {
    return { ok: false, errors: [`JSON parse error: ${(e as Error).message}`] };
  }
  const result = validateLevel(parsed);
  if (!result.ok) return { ok: false, errors: result.errors };
  return { ok: true, level: parsed as LevelDef };
}

/**
 * Drag-paint a cell with a deterministic paint mode ('on'/'off') instead of
 * toggling, so dragging across a row paints a consistent state.
 */
export function paintCell(
  level: LevelDef,
  x: number,
  y: number,
  tool: EditorTool,
  paint: 'on' | 'off',
): LevelDef {
  if (x < 0 || y < 0 || x >= level.width || y >= level.height) return level;
  const next = clone(level);
  const cell = next.tiles[y][x];

  if (tool === 'wall') {
    if (cell === 'S' || cell === 'G') return level;
    next.tiles[y][x] = paint === 'on' ? '#' : '.';
    if (next.tiles[y][x] === '#') {
      next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
      next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    }
    return next;
  }
  if (tool === 'start') {
    if (cell === '#' || cell === 'G') return level;
    for (let yy = 0; yy < next.height; yy++)
      for (let xx = 0; xx < next.width; xx++)
        if (next.tiles[yy][xx] === 'S') next.tiles[yy][xx] = '.';
    next.tiles[y][x] = 'S';
    next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
    next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    return next;
  }
  if (tool === 'goal') {
    if (cell === '#' || cell === 'S') return level;
    for (let yy = 0; yy < next.height; yy++)
      for (let xx = 0; xx < next.width; xx++)
        if (next.tiles[yy][xx] === 'G') next.tiles[yy][xx] = '.';
    next.tiles[y][x] = 'G';
    next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
    next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    return next;
  }
  if (tool === 'gear') {
    if (cell === '#' || cell === 'S' || cell === 'G') return level;
    next.tideGates = next.tideGates.filter((g) => !(g.x === x && g.y === y));
    const existing = next.gears.find((g) => g.x === x && g.y === y);
    if (paint === 'off') {
      if (existing) next.gears = next.gears.filter((g) => g.id !== existing.id);
    } else if (!existing) {
      next.gears.push({ id: nextId(next, 'g'), x, y, period: 2.5, phase: 0 });
    }
    return next;
  }
  if (tool === 'tide') {
    if (cell === '#' || cell === 'S' || cell === 'G') return level;
    next.gears = next.gears.filter((g) => !(g.x === x && g.y === y));
    const existing = next.tideGates.find((g) => g.x === x && g.y === y);
    if (paint === 'off') {
      if (existing) next.tideGates = next.tideGates.filter((g) => g.id !== existing.id);
    } else if (!existing) {
      next.tideGates.push({ id: nextId(next, 't'), x, y, period: 4, phase: 0, openFraction: 0.5 });
    }
    return next;
  }
  // erase
  const ent = findEntity(next, x, y);
  if (ent) {
    if (ent.kind === 'gear') next.gears = next.gears.filter((g) => g.id !== ent.id);
    else next.tideGates = next.tideGates.filter((g) => g.id !== ent.id);
    return next;
  }
  if (cell === '#') next.tiles[y][x] = '.';
  return next;
}

/** Decide the paint mode for a cell given the active tool (used at drag start). */
export function paintModeFor(
  level: LevelDef,
  x: number,
  y: number,
  tool: EditorTool,
): 'on' | 'off' {
  if (x < 0 || y < 0 || x >= level.width || y >= level.height) return 'on';
  const cell = level.tiles[y][x];
  if (tool === 'wall') return cell === '#' ? 'off' : 'on';
  if (tool === 'gear') return level.gears.some((g) => g.x === x && g.y === y) ? 'off' : 'on';
  if (tool === 'tide') return level.tideGates.some((g) => g.x === x && g.y === y) ? 'off' : 'on';
  return 'on';
}
