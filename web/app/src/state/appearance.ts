import { create } from 'zustand';

export type Appearance = 'light' | 'dark' | 'system';
export type ResolvedAppearance = 'light' | 'dark';

const APPEARANCE_KEY = 'musophone:appearance';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readStored(): string | null {
  try {
    return localStorage.getItem(APPEARANCE_KEY);
  } catch {
    return null;
  }
}

export function systemAppearance(): ResolvedAppearance {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light';
}

export function resolveAppearance(preference: Appearance = 'system'): ResolvedAppearance {
  return preference === 'system' ? systemAppearance() : preference;
}

function themeColorFor(resolved: ResolvedAppearance): string {
  return resolved === 'light' ? '#f4f4f6' : '#0a0b0d';
}

/** Apply the chosen appearance to the document. The accent is fixed to graphite. */
export function applyAppearance(preference: Appearance = 'dark'): void {
  if (typeof document === 'undefined') return;
  const resolved = resolveAppearance(preference);
  const root = document.documentElement;
  root.dataset.appearance = resolved;
  root.dataset.themePreference = preference;
  root.style.colorScheme = resolved;
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = themeColorFor(resolved);
}

interface AppearanceState {
  /** What the person chose: light, dark, or follow the system. */
  appearance: Appearance;
  setAppearance: (appearance: Appearance) => void;
}

export const useAppearance = create<AppearanceState>()((set) => ({
  appearance: (readStored() as Appearance | null) ?? 'system',
  setAppearance: (appearance) => {
    applyAppearance(appearance);
    try {
      localStorage.setItem(APPEARANCE_KEY, appearance);
    } catch {
      /* The UI still changes for this session. */
    }
    set({ appearance });
  },
}));

export function initAppearance(): void {
  const stored = readStored();
  const preference: Appearance = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
  applyAppearance(preference);

  // A system theme change applies while "System" is selected, without
  // remounting the app or touching the person's stored preference.
  if (typeof window !== 'undefined' && window.matchMedia) {
    const media = window.matchMedia(DARK_QUERY);
    media.addEventListener('change', () => {
      if (useAppearance.getState().appearance === 'system') {
        applyAppearance('system');
      }
    });
  }
}

if (typeof window !== 'undefined') {
  initAppearance();
}
