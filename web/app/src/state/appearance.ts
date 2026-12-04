import { create } from 'zustand';

export type Appearance = 'light' | 'dark' | 'system';
export type ResolvedAppearance = 'light' | 'dark';

/**
 * The accent palettes Settings offers.
 * Graphite is the default accent color for new installations.
 */
export const ACCENTS = [
  { id: 'graphite', name: 'Graphite', light: '#4b4b55', dark: '#b8b8c4' },
  { id: 'crimson', name: 'Crimson', light: '#c2173a', dark: '#ff4d67' },
  { id: 'rose', name: 'Rose', light: '#a81248', dark: '#ff5c8a' },
  { id: 'ember', name: 'Ember', light: '#a63d00', dark: '#ff8a4c' },
  { id: 'amber', name: 'Amber', light: '#8a5a00', dark: '#ffc14d' },
  { id: 'lime', name: 'Lime', light: '#456b00', dark: '#a8e05f' },
  { id: 'teal', name: 'Teal', light: '#00665f', dark: '#3fd6c4' },
  { id: 'blue', name: 'Blue', light: '#0057b8', dark: '#5aa9ff' },
  { id: 'violet', name: 'Violet', light: '#6425b5', dark: '#b38cff' },
] as const;

export type Accent = (typeof ACCENTS)[number]['id'];

const ACCENT_KEY = 'musophone:accent';
const APPEARANCE_KEY = 'musophone:appearance';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readStored(): string | null {
  try {
    return localStorage.getItem(APPEARANCE_KEY);
  } catch {
    return null;
  }
}

function readAccent(): Accent {
  try {
    const value = localStorage.getItem(ACCENT_KEY);
    if (ACCENTS.some((accent) => accent.id === value)) return value as Accent;
  } catch {
    /* Storage can be unavailable in private modes; default still works. */
  }
  return 'graphite';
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

/** Apply the chosen appearance and accent to the document. */
export function applyAppearance(preference: Appearance = 'dark', accent: Accent = readAccent()): void {
  if (typeof document === 'undefined') return;
  const resolved = resolveAppearance(preference);
  const root = document.documentElement;
  root.dataset.appearance = resolved;
  root.dataset.themePreference = preference;
  root.dataset.accent = accent;
  root.style.colorScheme = resolved;
  const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColor) themeColor.content = themeColorFor(resolved);
}

interface AppearanceState {
  /** What the person chose: light, dark, or follow the system. */
  appearance: Appearance;
  accent: Accent;
  setAppearance: (appearance: Appearance) => void;
  setAccent: (accent: Accent) => void;
}

export const useAppearance = create<AppearanceState>()((set, get) => ({
  appearance: (readStored() as Appearance | null) ?? 'system',
  accent: readAccent(),
  setAppearance: (appearance) => {
    applyAppearance(appearance, get().accent);
    try {
      localStorage.setItem(APPEARANCE_KEY, appearance);
    } catch {
      /* The UI still changes for this session. */
    }
    set({ appearance });
  },
  setAccent: (accent) => {
    applyAppearance(get().appearance, accent);
    try {
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {
      /* The UI still changes for this session. */
    }
    set({ accent });
  },
}));

export function initAppearance(): void {
  const stored = readStored();
  const preference: Appearance = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'system';
  applyAppearance(preference, readAccent());

  // A system theme change applies while "System" is selected, without
  // remounting the app or touching the person's stored preference.
  if (typeof window !== 'undefined' && window.matchMedia) {
    const media = window.matchMedia(DARK_QUERY);
    media.addEventListener('change', () => {
      if (useAppearance.getState().appearance === 'system') {
        applyAppearance('system', useAppearance.getState().accent);
      }
    });
  }
}

if (typeof window !== 'undefined') {
  initAppearance();
}
