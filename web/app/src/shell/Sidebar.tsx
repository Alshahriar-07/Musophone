import {
  ArrowUpRight,
  ChevronDown,
  Compass,
  Disc3,
  History,
  House,
  Info,
  Library,
  ListMusic,
  Music2,
  PanelLeftClose,
  PanelLeftOpen,
  Puzzle,
  Search,
  Settings,
  Sparkles,
  User,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { PrefetchLink, PrefetchNavLink } from '@/components/PrefetchLink';
import { Artwork } from '@/components/music/Artwork';
import { LogoMark } from '@/components/icons/LogoMark';
import { hrefFor } from '@/components/music/links';
import { config } from '@/config';
import { useLibraryPlaylists, useSignedIn } from '@/data/music/queries';
import { useSpotifyPlaylists } from '@/data/spotify/queries';
import { useExtensionUpdate } from '@/extension/useExtensionUpdate';
import { useSpotifySignedIn } from '@/extension/useSpotifyAuth';
import { useUi } from '@/state/ui';
import { AccountButton } from './AccountButton';

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  end?: boolean;
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/home', label: 'Home', icon: <House size={17} strokeWidth={1.7} /> },
  { to: '/search', label: 'Search', icon: <Search size={17} strokeWidth={1.7} /> },
  { to: '/new', label: 'Explore', icon: <Compass size={17} strokeWidth={1.7} /> },
];

/** The library's collections, in the app's order. */
const LIBRARY_NAV: NavItem[] = [
  { to: '/library/made-for-you', label: 'Made for You', icon: <Sparkles size={16} strokeWidth={1.7} /> },
  { to: '/library/artists', label: 'Artists', icon: <User size={16} strokeWidth={1.7} /> },
  { to: '/library/albums', label: 'Albums', icon: <Disc3 size={16} strokeWidth={1.7} /> },
  { to: '/library/songs', label: 'Songs', icon: <Music2 size={16} strokeWidth={1.7} /> },
  { to: '/library/playlists', label: 'Playlists', icon: <ListMusic size={16} strokeWidth={1.7} /> },
  { to: '/library/recent', label: 'History', icon: <History size={16} strokeWidth={1.7} /> },
];

/** A small section label, only in the expanded rail. */
function GroupLabel({ children, trailing }: { children: ReactNode; trailing?: ReactNode }) {
  return (
    <div className="mb-1 flex h-5 items-center justify-between px-2">
      <span className="text-[10px] font-semibold tracking-[0.12em] text-tertiary uppercase">{children}</span>
      {trailing}
    </div>
  );
}

/** One destination row: compact, quiet, one active surface. */
function NavRow({ item, collapsed, onNavigate, small = false }: { item: NavItem; collapsed: boolean; onNavigate: () => void; small?: boolean }) {
  return (
    <li className="relative group/nav-item">
      <PrefetchNavLink
        to={item.to}
        end={item.end}
        onClick={onNavigate}
        title={collapsed ? item.label : undefined}
        aria-label={item.label}
        className={
          collapsed
            ? 'relative mx-auto flex size-8 items-center justify-center rounded-[6px] text-secondary transition-colors hover:bg-hover hover:text-primary aria-[current=page]:bg-key-soft aria-[current=page]:text-key max-sm:size-10'
            : `group/row relative flex w-full items-center gap-2.5 rounded-[6px] px-2 text-secondary transition-colors hover:bg-hover hover:text-primary aria-[current=page]:bg-key-soft aria-[current=page]:text-key ${
                small ? 'h-8 text-[12px] max-sm:h-10' : 'h-8 text-[12.5px] font-medium max-sm:h-10'
              }`
        }
      >
        <span className="grid size-4.5 shrink-0 place-items-center">{item.icon}</span>
        {!collapsed && <span className="truncate">{item.label}</span>}
      </PrefetchNavLink>
      {collapsed && (
        <div className="pointer-events-none absolute top-1/2 left-[calc(100%+10px)] z-(--z-contextual-menus) hidden -translate-y-1/2 animate-menu-in whitespace-nowrap rounded-[6px] border border-hairline bg-overlay px-2.5 py-1.5 text-[11.5px] font-medium text-primary shadow-dialog group-hover/nav-item:block max-sm:hidden">
          {item.label}
        </div>
      )}
    </li>
  );
}

/**
 * A playlist's own cover at 22px, aligned to the one text baseline every row
 * shares. Playlists without a cover get a consistent neutral placeholder, not
 * a copied generic icon.
 */
function PlaylistArtwork({ src, collapsed }: { src: string | null; collapsed: boolean }) {
  const size = collapsed ? 24 : 22;
  if (src) {
    return (
      <span className="shrink-0 overflow-hidden rounded-[4px]" style={{ width: size, height: size }}>
        <Artwork src={src} displayWidth={size * 2} radius="4px" />
      </span>
    );
  }
  return (
    <span
      className="grid shrink-0 place-items-center rounded-[4px] border border-hairline bg-raised text-tertiary"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <ListMusic size={11} strokeWidth={1.7} />
    </span>
  );
}

function PlaylistRow({
  to,
  label,
  art,
  collapsed,
  onNavigate,
}: {
  to: string;
  label: string;
  art: string | null;
  collapsed: boolean;
  onNavigate: () => void;
}) {
  return (
    <li className="relative group/nav-item">
      <PrefetchNavLink
        to={to}
        onClick={onNavigate}
        title={collapsed ? label : undefined}
        aria-label={label}
        className={
          collapsed
            ? 'mx-auto flex size-8 items-center justify-center rounded-[6px] transition-colors hover:bg-hover aria-[current=page]:bg-key-soft aria-[current=page]:text-key max-sm:size-10'
            : 'group/row flex h-8 w-full items-center gap-2.5 rounded-[6px] px-2 text-[12px] text-secondary transition-colors hover:bg-hover hover:text-primary aria-[current=page]:bg-key-soft aria-[current=page]:text-key max-sm:h-10'
        }
      >
        <PlaylistArtwork src={art} collapsed={collapsed} />
        {!collapsed && <span className="truncate">{label}</span>}
      </PrefetchNavLink>
      {collapsed && (
        <div className="pointer-events-none absolute top-1/2 left-[calc(100%+10px)] z-(--z-contextual-menus) hidden -translate-y-1/2 animate-menu-in whitespace-nowrap rounded-[6px] border border-hairline bg-overlay px-2.5 py-1.5 text-[11.5px] font-medium text-primary shadow-dialog group-hover/nav-item:block max-sm:hidden">
          {label}
        </div>
      )}
    </li>
  );
}

/**
 * The rail: one pane, not a stack of cards. Navigation at the top, the
 * library and its playlists in the one scrolling region, the account at the
 * foot. Rows share one height so the column reads as a list, not a widget tray.
 */
export function Sidebar() {
  const drawerOpen = useUi((s) => s.drawerOpen);
  const setDrawerOpen = useUi((s) => s.setDrawerOpen);
  const collapsed = useUi((s) => s.sidebarCollapsed);
  const toggleCollapsed = useUi((s) => s.toggleSidebar);
  const update = useExtensionUpdate();
  const signedIn = useSignedIn();
  const spotifySignedIn = useSpotifySignedIn();
  const playlists = useLibraryPlaylists();
  const spotifyPlaylists = useSpotifyPlaylists();
  // The playlist list is long on real accounts; let it fold away without
  // taking the library sections with it.
  const [playlistsOpen, setPlaylistsOpen] = useState(true);
  const close = () => setDrawerOpen(false);

  return (
    <>
      <nav
        className="rail group/rail relative z-(--z-web-chrome) flex h-full shrink-0 flex-col transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] max-sm:fixed max-sm:inset-y-0 max-sm:left-0 max-sm:z-(--z-modal) max-sm:w-[min(300px,86vw)] max-sm:-translate-x-[calc(100%+2px)] max-sm:bg-panel max-sm:p-1.5 max-sm:shadow-dialog max-sm:transition-transform max-sm:duration-(--duration-panel) max-sm:data-[open=true]:translate-x-0"
        data-open={drawerOpen}
        data-collapsed={collapsed}
        aria-label="Main"
        style={{ width: collapsed ? 'var(--web-navigation-collapsed)' : 'var(--web-navigation-width)' }}
      >
        <div className="ui-panel flex h-full min-h-0 flex-col overflow-hidden rounded-none border-0 p-1.5 max-sm:rounded-[12px] max-sm:border">
          {/* Brand */}
          <div className={collapsed ? 'flex justify-center py-1' : 'flex items-center justify-between gap-2 px-1.5 py-1'}>
            {collapsed ? (
              <button
                type="button"
                className="relative grid size-8 place-items-center rounded-[6px] text-primary transition-colors hover:bg-hover active:scale-95"
                aria-label="Expand sidebar"
                title="Expand sidebar"
                onClick={toggleCollapsed}
              >
                <LogoMark size={20} />
                <span className="absolute inset-0 grid place-items-center rounded-[6px] bg-black/40 opacity-0 transition-opacity group-hover/rail:opacity-100">
                  <PanelLeftOpen size={15} />
                </span>
              </button>
            ) : (
              <>
                <PrefetchLink
                  to="/home"
                  className="flex min-w-0 items-center gap-2 rounded-[5px] px-0.5 py-0.5"
                  aria-label="MusoPhone, Home"
                  onClick={close}
                >
                  <LogoMark size={20} className="shrink-0" />
                  <span className="truncate text-[13px] font-bold tracking-[-0.02em] text-primary">MusoPhone</span>
                </PrefetchLink>
                <button
                  type="button"
                  className="ui-icon-btn size-7 max-sm:hidden"
                  aria-label="Collapse sidebar"
                  aria-expanded={true}
                  title="Collapse sidebar"
                  onClick={toggleCollapsed}
                >
                  <PanelLeftClose size={15} strokeWidth={1.7} />
                </button>
              </>
            )}
          </div>

          {/* Primary navigation */}
          <ul className="mt-1 flex flex-col gap-px">
            {PRIMARY_NAV.map((item) => (
              <NavRow key={item.to} item={item} collapsed={collapsed} onNavigate={close} />
            ))}
          </ul>

          <div className="mx-2 my-2 h-px shrink-0 bg-hairline" aria-hidden="true" />

          {/* Library */}
          <div className={collapsed ? 'flex justify-center pb-1' : 'flex h-6 items-center px-2'}>
            <PrefetchLink
              to="/library/playlists"
              onClick={close}
              className={
                collapsed
                  ? 'grid size-8 place-items-center rounded-[6px] text-secondary transition-colors hover:bg-hover hover:text-primary max-sm:size-10'
                  : 'flex min-w-0 items-center gap-2 text-[10.5px] font-semibold tracking-[0.12em] text-tertiary uppercase transition-colors hover:text-secondary'
              }
              aria-label="Your Library"
              title={collapsed ? 'Your Library' : undefined}
            >
              <Library size={16} strokeWidth={1.7} />
              {!collapsed && <span className="truncate">Your Library</span>}
            </PrefetchLink>
          </div>

          <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-0.5 [scrollbar-width:thin] [scrollbar-color:rgb(255_255_255/0.12)_transparent]">
            <ul className="mt-1 flex flex-col gap-px">
              {LIBRARY_NAV.map((item) => (
                <NavRow key={item.to} item={item} collapsed={collapsed} onNavigate={close} small />
              ))}
            </ul>

            {signedIn && playlists.data && playlists.data.length > 0 && (
              <>
                {!collapsed && <GroupLabel trailing={<span className="text-[10px] tabular-nums text-tertiary">{playlists.data.length}</span>}>Playlists</GroupLabel>}
                <ul className="flex flex-col gap-px">
                  {playlists.data.map((playlist) => (
                    <PlaylistRow
                      key={playlist.id}
                      to={hrefFor(playlist) ?? '/library/playlists'}
                      label={playlist.title}
                      art={playlist.thumbnail}
                      collapsed={collapsed}
                      onNavigate={close}
                    />
                  ))}
                </ul>
              </>
            )}

            {spotifySignedIn && spotifyPlaylists.data && spotifyPlaylists.data.length > 0 && (
              <>
                {!collapsed && <GroupLabel>From Spotify</GroupLabel>}
                <ul className="flex flex-col gap-px">
                  {spotifyPlaylists.data.map((playlist) => (
                    <PlaylistRow
                      key={playlist.id}
                      to={`/spotify/playlist/${encodeURIComponent(playlist.id)}`}
                      label={playlist.name}
                      art={playlist.imageUrl}
                      collapsed={collapsed}
                      onNavigate={close}
                    />
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* Foot */}
          <div className="mt-1.5 shrink-0 border-t border-hairline pt-1.5">
            <ul className="flex flex-col gap-px">
              <NavRow
                item={{ to: '/extension', label: 'Extension', icon: <Puzzle size={15} strokeWidth={1.7} /> }}
                collapsed={collapsed}
                onNavigate={close}
                small
              />
              <NavRow
                item={{ to: '/about', label: 'About', icon: <Info size={15} strokeWidth={1.7} /> }}
                collapsed={collapsed}
                onNavigate={close}
                small
              />
            </ul>

            <div className={collapsed ? 'mt-1 flex justify-center' : 'mt-1 px-1'}>
              <AccountButton compact={collapsed} />
            </div>

            <div className="mt-1 flex h-6 items-center justify-between gap-2 px-2 text-tertiary">
              {!collapsed && (
                <div className="flex min-w-0 items-center gap-2">
                  <a
                    className="inline-flex items-center gap-1 text-[10.5px] text-tertiary transition-colors hover:text-secondary"
                    href={config.androidAppUrl}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <span>Android</span>
                    <ArrowUpRight size={10} />
                  </a>
                  <span className="text-[10px] tabular-nums text-tertiary/60">v{config.version}</span>
                  {update.state === 'available' && <span className="size-1 rounded-full bg-key" aria-label="Update available" />}
                </div>
              )}
              <PrefetchNavLink
                to="/settings"
                className="ui-icon-btn ml-auto size-6 aria-[current=page]:bg-hover aria-[current=page]:text-primary"
                aria-label="Settings"
                title="Settings"
                onClick={close}
              >
                <Settings size={14} strokeWidth={1.7} />
              </PrefetchNavLink>
            </div>
          </div>
        </div>
      </nav>

      {drawerOpen && <div className="ui-scrim fixed inset-0 z-[calc(var(--z-modal)-1)] hidden max-sm:block" onClick={close} aria-hidden="true" />}
    </>
  );
}
