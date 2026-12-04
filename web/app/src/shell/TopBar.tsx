import { Menu } from 'lucide-react';
import { PrefetchLink } from '@/components/PrefetchLink';
import { LogoMark } from '@/components/icons/LogoMark';
import { SearchField } from '@/components/music/SearchField';
import { useExtension, type ExtensionStatus } from '@/extension/useExtension';
import { useUi } from '@/state/ui';
import { useLocation } from 'react-router';

/** The page a path opens, as the command bar and the document title name it. */
const TITLES: [RegExp, string][] = [
  [/^\/$|^\/home/, 'Home'],
  [/^\/search/, 'Search'],
  [/^\/new/, 'Explore'],
  [/^\/library/, 'Library'],
  [/^\/album/, 'Album'],
  [/^\/artist/, 'Artist'],
  [/^\/playlist/, 'Playlist'],
  [/^\/browse/, 'Browse'],
  [/^\/spotify/, 'Spotify'],
  [/^\/settings\/listen-together|^\/invite/, 'Listen Together'],
  [/^\/settings\/discord/, 'Discord'],
  [/^\/settings/, 'Settings'],
  [/^\/extension/, 'Extension'],
  [/^\/about/, 'About'],
];

export function pageTitleFor(pathname: string): string | undefined {
  return TITLES.find(([pattern]) => pattern.test(pathname))?.[1];
}

/**
 * The extension's state as a quiet inline note, not a badge: one dot and a
 * word. The diagnostics sentence is still there on hover, and the whole note
 * opens the Extension page.
 */
function ExtensionStatusNote({ status }: { status: ExtensionStatus }) {
  const checking = status.state === 'checking';
  const connected = status.state === 'present';
  const hint = checking
    ? 'Checking for the MusoPhone extension…'
    : status.state === 'present'
      ? `MusoPhone extension ${status.extension.info.version}, ${status.extension.info.browser}, via ${status.extension.bridge.transport === 'external' ? 'direct messaging' : 'the page relay'}.`
      : status.diagnostics.hint;
  return (
    <PrefetchLink
      to="/extension"
      className="group flex h-8 shrink-0 items-center gap-2 rounded-[6px] px-1.5 transition-colors hover:bg-white/[0.04]"
      title={hint}
      aria-live="polite"
    >
      <span
        className={`size-[5px] shrink-0 rounded-full ${
          checking ? 'animate-pulse bg-tertiary' : connected ? 'bg-green' : 'bg-tertiary/70'
        }`}
        aria-hidden="true"
      />
      <span className="text-[11.5px] font-medium whitespace-nowrap text-secondary group-hover:text-primary">
        <span className="hidden md:inline">
          {checking ? 'Checking extension' : connected ? 'Extension connected' : 'Extension not detected'}
        </span>
        <span className="md:hidden">{checking ? 'Checking' : connected ? 'Connected' : 'Not detected'}</span>
      </span>
      {connected && <span className="hidden text-[10.5px] tabular-nums text-tertiary lg:inline">v{status.extension.info.version}</span>}
    </PrefetchLink>
  );
}

/**
 * The command bar: where you are, search, and whether the extension answered.
 * It is deliberately thin — a title, a field, a note — so the page below is
 * the first thing with weight.
 */
export function TopBar() {
  const setDrawerOpen = useUi((s) => s.setDrawerOpen);
  const extension = useExtension();
  const { pathname } = useLocation();
  // Home draws the drawer's handle at the head of its own category rail, the
  // way the phone does, so the bar does not put a second one above it.
  const railCarriesMenu = pathname === '/' || pathname.startsWith('/home');

  return (
    <header className="relative flex h-(--mobile-top-bar-height) shrink-0 items-center gap-3 border-b border-hairline px-5 max-sm:px-3">
      {!railCarriesMenu && (
        <button
          className="ui-icon-btn size-8 shrink-0 text-primary sm:hidden"
          aria-label="Open menu"
          onClick={() => setDrawerOpen(true)}
        >
          <Menu size={18} strokeWidth={1.8} />
        </button>
      )}
      <PrefetchLink to="/home" className="inline-flex items-center gap-2 sm:hidden" aria-label="MusoPhone, Home">
        <LogoMark size={18} />
        <span className="text-[13px] font-semibold tracking-[-0.02em]">MusoPhone</span>
      </PrefetchLink>

      <div className="hidden min-w-0 items-center gap-2 sm:flex">
        <p className="truncate text-[12px] font-medium text-secondary">{pageTitleFor(pathname) ?? 'MusoPhone'}</p>
      </div>

      <div className="flex-1" />

      {pathname !== '/search' && (
        <div className="hidden w-[min(300px,30vw)] lg:block">
          <SearchField compact />
        </div>
      )}

      <ExtensionStatusNote status={extension} />
    </header>
  );
}
