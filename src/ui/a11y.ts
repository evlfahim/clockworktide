// Accessibility preferences: high-contrast theme and reduced-motion mode.
export interface A11yPrefs {
  highContrast: boolean;
  reducedMotion: boolean;
}

const KEY = 'clockworktide:a11y';

export function loadA11y(): A11yPrefs {
  const defaults = { highContrast: false, reducedMotion: false };
  try {
    if (typeof localStorage === 'undefined') return defaults;
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
    return {
      highContrast:
        typeof parsed.highContrast === 'boolean' ? parsed.highContrast : defaults.highContrast,
      reducedMotion:
        typeof parsed.reducedMotion === 'boolean' ? parsed.reducedMotion : defaults.reducedMotion,
    };
  } catch {
    return defaults;
  }
}

export function saveA11y(prefs: A11yPrefs): void {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    /* ignore */
  }
}

export function systemReducedMotion(): boolean {
  try {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  } catch {
    return false;
  }
}

export function applyA11y(prefs: A11yPrefs, root: HTMLElement = document.documentElement): void {
  root.classList.toggle('high-contrast', prefs.highContrast);
  root.classList.toggle('reduced-motion', prefs.reducedMotion);
  root.style.setProperty('--a11y-contrast', prefs.highContrast ? '1' : '0');
}

export function effectiveReducedMotion(prefs: A11yPrefs): boolean {
  return prefs.reducedMotion || systemReducedMotion();
}
