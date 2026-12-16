import { Menu } from 'lucide-react';
import { PrefetchLink } from '@/components/PrefetchLink';
import { LogoMark } from '@/components/icons/LogoMark';
import { SearchField } from '@/components/music/SearchField';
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
 * The command bar: where you are and search. It is deliberately thin — a
 * title and a field — so the page below is the first thing with weight.
 */
export function TopBar() {
  const setDrawerOpen = useUi((s) => s.setDrawerOpen);
  const { pathname } = useLocation();
  const pageTitle = pageTitleFor(pathname);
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

      <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
        {pageTitle && (
          <span className="truncate text-[12px] font-medium tracking-[0.005em] text-tertiary">{pageTitle}</span>
        )}
      </div>
      <div className="min-w-0 flex-1 md:hidden" />

      {pathname !== '/search' && (
        <div className="hidden w-[min(300px,30vw)] lg:block">
          <SearchField compact />
        </div>
      )}
    </header>
  );
}
