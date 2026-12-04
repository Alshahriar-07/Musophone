import { Compass, Library, Radio, Search } from 'lucide-react';
import { PrefetchNavLink } from '@/components/PrefetchLink';

/**
 * The bottom destinations, in the order the phone's bar uses: listen, find,
 * browse, keep. They are the web app's own destinations — Profile does not
 * exist on the web, so the bar stops at the four pages it can actually open.
 */
const DESTINATIONS = [
  { to: '/home', label: 'Home', Icon: Compass },
  { to: '/search', label: 'Search', Icon: Search },
  { to: '/new', label: 'Explore', Icon: Radio },
  { to: '/library/playlists', label: 'Library', Icon: Library },
];

/**
 * The Android v4.2 bottom navigation, on phones only.
 *
 * Full width, on the window's own edge, with no border, no rounded outer plate
 * and no floating capsule: a black ramp that is nearly clear at its top edge —
 * the soft shadow over the page — and near-opaque behind the labels, over an
 * 18px blur of whatever is scrolling under it. The mini player sits directly
 * above it, and the gesture inset is padded rather than covered.
 *
 * Desktop keeps the rail; this is `sm:hidden`, so nothing is forced onto a
 * large screen.
 */
export function MobileNav() {
  return (
    <nav
      aria-label="Primary"
      className="relative z-(--z-web-chrome) flex w-full shrink-0 items-stretch justify-around bg-gradient-to-b from-black/30 via-black/65 to-black/90 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] shadow-[0_-12px_30px_-10px_rgba(0,0,0,0.7)] backdrop-blur-[18px] sm:hidden"
    >
      {DESTINATIONS.map(({ to, label, Icon }) => (
        <PrefetchNavLink
          key={to}
          to={to}
          className="group flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 pt-1 pb-0.5 text-white/55 transition-colors aria-[current=page]:text-white active:scale-95"
        >
          <Icon size={22} strokeWidth={2} />
          <span className="text-[10px] font-medium tracking-[0.01em]">{label}</span>
        </PrefetchNavLink>
      ))}
    </nav>
  );
}
