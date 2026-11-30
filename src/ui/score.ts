// Score computation: time bonus, gear-efficiency bonus, star rating.
import { findGoal, findStart, type GameState } from '../engine';

export interface ScoreBreakdown {
  timeBonus: number;
  efficiencyBonus: number;
  total: number;
  stars: number; // 0-3
  parMoves: number;
}

export function parMoves(state: GameState): number {
  const s = findStart(state.level);
  const g = findGoal(state.level);
  return Math.abs(g.x - s.x) + Math.abs(g.y - s.y);
}

export function computeScore(state: GameState): ScoreBreakdown {
  const lvl = state.level;
  const pm = parMoves(state);
  const timeBonus = state.status === 'won'
    ? Math.max(0, Math.round((lvl.parTime - state.elapsed) * 10))
    : 0;
  const efficiencyBonus = state.status === 'won'
    ? Math.max(0, (pm * 2 - state.moves) * 5)
    : 0;
  const total = timeBonus + efficiencyBonus;
  let stars = 0;
  if (state.status === 'won') {
    stars = 1;
    if (state.elapsed <= lvl.parTime) stars = 2;
    if (state.elapsed <= lvl.parTime && state.moves <= pm) stars = 3;
  }
  return { timeBonus, efficiencyBonus, total, stars, parMoves: pm };
}
