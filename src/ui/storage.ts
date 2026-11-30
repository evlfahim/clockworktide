// localStorage best-time tracking for ClockworkTide.
import type { GameState } from '../engine';
import { computeScore } from './score';

export interface BestRecord {
  levelId: string;
  bestTime: number; // seconds, lower is better
  bestStars: number;
  bestScore: number;
  plays: number;
}

const KEY_PREFIX = 'clockworktide:best:';

function storage(): Storage | null {
  try {
    if (typeof localStorage !== 'undefined') return localStorage;
  } catch {
    /* ignore */
  }
  return null;
}

export function loadBest(levelId: string): BestRecord | null {
  const s = storage();
  if (!s) return null;
  try {
    const raw = s.getItem(KEY_PREFIX + levelId);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BestRecord;
    if (typeof parsed.bestTime !== 'number' || typeof parsed.bestStars !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveBest(state: GameState): BestRecord | null {
  if (state.status !== 'won') return null;
  const s = storage();
  if (!s) return null;
  const score = computeScore(state);
  const prev = loadBest(state.level.id);
  const record: BestRecord = {
    levelId: state.level.id,
    bestTime: prev ? Math.min(prev.bestTime, state.elapsed) : state.elapsed,
    bestStars: prev ? Math.max(prev.bestStars, score.stars) : score.stars,
    bestScore: prev ? Math.max(prev.bestScore, score.total) : score.total,
    plays: (prev?.plays ?? 0) + 1,
  };
  try {
    s.setItem(KEY_PREFIX + state.level.id, JSON.stringify(record));
  } catch {
    /* ignore quota errors */
  }
  return record;
}

export function clearBest(levelId: string): void {
  const s = storage();
  if (!s) return;
  try {
    s.removeItem(KEY_PREFIX + levelId);
  } catch {
    /* ignore */
  }
}
