import { describe, it, expect, beforeAll, beforeEach } from 'vitest';

const store = new Map<string, string>();
beforeAll(() => {
  (globalThis as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => {
      store.set(k, String(v));
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
    length: 0,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
  } as Storage;
});

import { loadA11y, saveA11y, applyA11y, effectiveReducedMotion } from './a11y';

function fakeRoot() {
  const classes = new Set<string>();
  return {
    classList: {
      toggle: (c: string, force?: boolean) => {
        const on = force === undefined ? !classes.has(c) : force;
        if (on) classes.add(c);
        else classes.delete(c);
      },
      contains: (c: string) => classes.has(c),
    },
    style: { setProperty: () => {} },
  } as unknown as HTMLElement;
}

describe('a11y prefs', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to off', () => {
    expect(loadA11y()).toEqual({ highContrast: false, reducedMotion: false });
  });

  it('round-trips through localStorage', () => {
    saveA11y({ highContrast: true, reducedMotion: true });
    expect(loadA11y()).toEqual({ highContrast: true, reducedMotion: true });
  });

  it('ignores malformed stored values', () => {
    localStorage.setItem('clockworktide:a11y', '{"highContrast":"yes"}');
    expect(loadA11y()).toEqual({ highContrast: false, reducedMotion: false });
  });

  it('applyA11y toggles root classes', () => {
    const el = fakeRoot();
    applyA11y({ highContrast: true, reducedMotion: false }, el);
    expect(el.classList.contains('high-contrast')).toBe(true);
    expect(el.classList.contains('reduced-motion')).toBe(false);
    applyA11y({ highContrast: false, reducedMotion: true }, el);
    expect(el.classList.contains('high-contrast')).toBe(false);
    expect(el.classList.contains('reduced-motion')).toBe(true);
  });

  it('effectiveReducedMotion respects stored pref', () => {
    expect(effectiveReducedMotion({ highContrast: false, reducedMotion: true })).toBe(true);
  });
});
