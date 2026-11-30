// Touch/pointer swipe gesture detection for the game canvas.
import type { Direction } from '../engine';

export interface SwipeResult {
  dir: Direction;
  distance: number;
}

export const SWIPE_THRESHOLD = 24;

export function directionFromDelta(dx: number, dy: number): Direction | null {
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  if (Math.max(absX, absY) < SWIPE_THRESHOLD) return null;
  if (absX > absY) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export function swipeFromPoints(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
): SwipeResult | null {
  const dx = endX - startX;
  const dy = endY - startY;
  const dir = directionFromDelta(dx, dy);
  if (!dir) return null;
  return { dir, distance: Math.hypot(dx, dy) };
}

export interface SwipeHandler {
  onPointerDown(x: number, y: number): void;
  onPointerUp(x: number, y: number): Direction | null;
  onPointerCancel(): void;
}

export function createSwipeHandler(onSwipe: (dir: Direction) => void): SwipeHandler {
  let startX = 0;
  let startY = 0;
  let active = false;
  return {
    onPointerDown(x, y) {
      startX = x;
      startY = y;
      active = true;
    },
    onPointerUp(x, y) {
      if (!active) return null;
      active = false;
      const result = swipeFromPoints(startX, startY, x, y);
      if (result) onSwipe(result.dir);
      return result ? result.dir : null;
    },
    onPointerCancel() {
      active = false;
    },
  };
}
