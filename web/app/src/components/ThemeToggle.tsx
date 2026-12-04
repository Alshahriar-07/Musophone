import { Moon, Sun } from 'lucide-react';
import { resolveAppearance, useAppearance } from '@/state/appearance';

/**
 * The small light/dark switch: one icon button, no capsule. The icon reflects
 * the appearance currently on screen; pressing it sets the opposite explicit
 * theme, so the choice persists through navigation and reloads.
 */
export function ThemeToggle() {
  const appearance = useAppearance((s) => s.appearance);
  const setAppearance = useAppearance((s) => s.setAppearance);
  const resolved = resolveAppearance(appearance);
  const next = resolved === 'dark' ? 'light' : 'dark';
  const label = next === 'light' ? 'Switch to light theme' : 'Switch to dark theme';
  const Icon = resolved === 'dark' ? Moon : Sun;

  return (
    <button
      type="button"
      className="ui-icon-btn size-8"
      aria-label={label}
      title={label}
      onClick={() => setAppearance(next)}
    >
      <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
    </button>
  );
}
