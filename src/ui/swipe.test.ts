import { describe, it, expect, vi } from 'vitest';
import { directionFromDelta, swipeFromPoints, createSwipeHandler, SWIPE_THRESHOLD } from './swipe';

describe('swipe', () => {
  it('returns null below threshold', () => {
    expect(directionFromDelta(SWIPE_THRESHOLD - 1, 0)).toBeNull();
    expect(directionFromDelta(10, 10)).toBeNull();
  });
  it('detects dominant axis direction', () => {
    expect(directionFromDelta(40, 5)).toBe('right');
    expect(directionFromDelta(-40, 5)).toBe('left');
    expect(directionFromDelta(5, 40)).toBe('down');
    expect(directionFromDelta(5, -40)).toBe('up');
  });
  it('swipeFromPoints returns distance and dir', () => {
    const r = swipeFromPoints(0, 0, 30, 10);
    expect(r?.dir).toBe('right');
    expect(r?.distance).toBeGreaterThan(30);
  });
  it('handler fires on swipe and ignores cancel', () => {
    const onSwipe = vi.fn();
    const h = createSwipeHandler(onSwipe);
    h.onPointerDown(100, 100);
    h.onPointerUp(160, 105);
    expect(onSwipe).toHaveBeenCalledWith('right');
    h.onPointerDown(0, 0);
    h.onPointerCancel();
    expect(h.onPointerUp(100, 100)).toBeNull();
    expect(onSwipe).toHaveBeenCalledTimes(1);
  });
});
