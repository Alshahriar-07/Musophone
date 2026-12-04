import { Compass, Library, Music2, Search } from 'lucide-react';
import { PrefetchNavLink } from '@/components/PrefetchLink';

/**
 * The four destinations on a phone: listen, find, explore, keep.
 */
const DESTINATIONS = [
  { to: '/home', label: 'Home', Icon: Compass },
  { to: '/search', label: 'Search', Icon: Search },
  { to: '/new', label: 'Explore', Icon: Music2 },
  { to: '/library/playlists', label: 'Library', Icon: Library },
];

/**
 * The phone's bottom bar: one charcoal pane on the window's lower edge, a
 * single hairline above it, and the gesture inset padded rather than covered.
 * Desktop keeps the rail; this is `sm:hidden`.
 */
export function MobileNav() {
  return (
    <nav
      aria-label="Primary"
      className="relative z-(--z-web-chrome) flex w-full shrink-0 items-stretch border-t border-hairline bg-panel pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] sm:hidden"
    >
      {DESTINATIONS.map(({ to, label, Icon }) => (
        <PrefetchNavLink
          key={to}
          to={to}
          className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-1 pt-1 pb-1 text-tertiary transition-colors aria-[current=page]:text-primary active:scale-95"
        >
          <Icon size={20} strokeWidth={1.8} />
          <span className="text-[10px] font-medium tracking-[0.01em]">{label}</span>
        </PrefetchNavLink>
      ))}
    </nav>
  );
}
