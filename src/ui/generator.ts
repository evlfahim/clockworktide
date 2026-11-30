// Seed-based level generator: deterministic LevelDef from a numeric seed.
import type { LevelDef, GearDef, TideGateDef } from '../engine';

/** mulberry32: tiny deterministic PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GenerateOptions {
  width?: number;
  height?: number;
  wallDensity?: number;
  gearCount?: number;
  gateCount?: number;
  name?: string;
}

/** Generate a deterministic, valid level from a seed. */
export function generateLevel(seed: number, opts: GenerateOptions = {}): LevelDef {
  const rng = mulberry32(seed);
  const width = opts.width ?? 7 + Math.floor(rng() * 3); // 7-9
  const height = opts.height ?? 5 + Math.floor(rng() * 2); // 5-6
  const wallDensity = opts.wallDensity ?? 0.12;
  const gearCount = opts.gearCount ?? 1 + Math.floor(rng() * 3); // 1-3
  const gateCount = opts.gateCount ?? 1 + Math.floor(rng() * 2); // 1-2

  const start = { x: 0, y: 0 };
  const goal = { x: width - 1, y: height - 1 };

  const tiles: string[][] = [];
  for (let y = 0; y < height; y++) {
    const row: string[] = [];
    for (let x = 0; x < width; x++) {
      const isStart = x === start.x && y === start.y;
      const isGoal = x === goal.x && y === goal.y;
      if (isStart) row.push('S');
      else if (isGoal) row.push('G');
      else if (rng() < wallDensity) row.push('#');
      else row.push('.');
    }
    tiles.push(row);
  }

  const freeCells: { x: number; y: number }[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = tiles[y][x];
      if (t === '.') freeCells.push({ x, y });
    }
  }
  // shuffle free cells deterministically
  for (let i = freeCells.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [freeCells[i], freeCells[j]] = [freeCells[j], freeCells[i]];
  }

  const gears: GearDef[] = [];
  const tideGates: TideGateDef[] = [];
  let cursor = 0;
  for (let i = 0; i < gearCount && cursor < freeCells.length; i++, cursor++) {
    const c = freeCells[cursor];
    gears.push({
      id: `g${i + 1}`,
      x: c.x,
      y: c.y,
      period: Math.round((1.8 + rng() * 2.4) * 10) / 10,
      phase: Math.min(0.9, Math.round(rng() * 10) / 10),
    });
  }
  for (let i = 0; i < gateCount && cursor < freeCells.length; i++, cursor++) {
    const c = freeCells[cursor];
    tideGates.push({
      id: `t${i + 1}`,
      x: c.x,
      y: c.y,
      period: Math.round((2.5 + rng() * 2.5) * 10) / 10,
      phase: Math.min(0.9, Math.round(rng() * 10) / 10),
      openFraction: Math.round((0.4 + rng() * 0.3) * 10) / 10,
    });
  }

  // Guarantee a static path exists: BFS over non-wall cells; if blocked, carve an L-path.
  const reachable = () => {
    const seen = new Set<string>([`${start.x},${start.y}`]);
    const q = [start];
    while (q.length) {
      const c = q.shift()!;
      if (c.x === goal.x && c.y === goal.y) return true;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = c.x + dx,
          ny = c.y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        if (tiles[ny][nx] === '#') continue;
        const k = `${nx},${ny}`;
        if (!seen.has(k)) {
          seen.add(k);
          q.push({ x: nx, y: ny });
        }
      }
    }
    return false;
  };
  if (!reachable()) {
    let x = start.x,
      y = start.y;
    while (x !== goal.x || y !== goal.y) {
      if (x !== goal.x) x += Math.sign(goal.x - x);
      else y += Math.sign(goal.y - y);
      if (tiles[y][x] === '#') tiles[y][x] = '.';
    }
  }

  const size = width + height;
  const countdown = Math.round(18 + size * 1.6);
  const parTime = Math.round(6 + size * 0.9);

  return {
    id: `gen-${seed}`,
    name: opts.name ?? `Generated ${seed}`,
    width,
    height,
    tiles,
    gears,
    tideGates,
    countdown,
    parTime,
    seed,
  };
}
