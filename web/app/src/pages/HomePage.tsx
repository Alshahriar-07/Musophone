import { useEffect, useRef, useState } from 'react';
import { Play, Radio } from 'lucide-react';
import { CategoryRail, type HomeCategory } from '@/components/music/CategoryRail';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { Artwork } from '@/components/music/Artwork';
import { Shelves } from '@/components/music/ShelfView';
import { LoadError, LoadMoreError, NeedsExtension } from '@/components/music/States';
import { playList, playTrack } from '@/components/music/play';
import { useHome, useLibrary, useYouTubeReady } from '@/data/music/queries';
import type { Track } from '@/data/music/types';
import { HomeSkeleton } from '@/skeletons/PageSkeletons';
import { ShelfSkeleton } from '@/skeletons/ShelfSkeleton';

const RECENT_TITLE = 'Recently Played';
const RECENT_LIMIT = 12;
const RECENT_SOURCE = { title: RECENT_TITLE, type: 'home' as const };

function useRecentlyPlayed(): Track[] {
  const history = useLibrary('recent');
  const first = history.data?.pages[0]?.data.tracks ?? [];
  const seen = new Set<string>();
  return first.filter((t) => !seen.has(t.videoId) && seen.add(t.videoId)).slice(0, RECENT_LIMIT);
}

/**
 * Jump Back In: a compact grid of the songs you left off on. Each row is a
 * charcoal card with the cover, the name and the artist; the play disc appears
 * on hover. It shows more than a rail in the same height, and nothing scrolls
 * sideways to reach it.
 */
function QuickAccessRail({ tracks }: { tracks: Track[] }) {
  const items = tracks.slice(0, RECENT_LIMIT);
  if (items.length === 0) return null;

  return (
    <section className="mt-2 mb-7" aria-label="Jump Back In">
      <div className="ui-page mb-2.5 flex min-h-7 items-center justify-between gap-3">
        <h2 className="ui-section-title">Jump Back In</h2>
        <PrefetchLink
          to="/library/recent"
          className="text-[12px] font-medium text-secondary transition-colors hover:text-primary"
        >
          Show all
        </PrefetchLink>
      </div>

      <ul className="ui-page grid grid-cols-2 gap-2 lg:grid-cols-3 2xl:grid-cols-4">
        {items.map((track, idx) => {
          const artistName = track.artists.map((a) => a.name).join(', ') || 'Unknown Artist';
          return (
            <li key={track.videoId}>
              <div
                tabIndex={0}
                role="button"
                className="ui-card group flex cursor-pointer items-center gap-3 p-2 pr-2.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-key/60"
                onClick={() => playList(tracks, idx, { source: RECENT_SOURCE })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playList(tracks, idx, { source: RECENT_SOURCE });
                  }
                }}
              >
                <div className="relative size-11 shrink-0 overflow-hidden rounded-[6px] bg-inset">
                  <Artwork src={track.thumbnail} displayWidth={48} className="size-full object-cover" />
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[12.5px] font-semibold leading-[16px] text-primary">{track.title}</span>
                  <span className="truncate text-[11.5px] leading-[15px] text-secondary">{artistName}</span>
                </div>

                <button
                  type="button"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-action text-action-ink opacity-0 transition-[opacity,transform] duration-150 group-hover:opacity-100 focus-visible:opacity-100 active:scale-95"
                  aria-label={`Play ${track.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    playTrack(track, undefined, RECENT_SOURCE);
                  }}
                >
                  <Play size={14} fill="currentColor" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A quiet invitation to a shared listening room. */
function ListenTogetherBanner() {
  return (
    <div className="ui-page mb-8">
      <div className="ui-card ui-card--static flex flex-wrap items-center justify-between gap-4 rounded-[12px] p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[9px] border border-hairline bg-white/[0.04] text-secondary">
            <Radio size={18} strokeWidth={1.8} />
          </span>
          <div className="flex min-w-0 flex-col">
            <span className="text-[13px] font-semibold text-primary">Listen Together</span>
            <span className="text-[12px] text-secondary">
              Sync playback in real-time with friends in a shared listening room.
            </span>
          </div>
        </div>
        <PrefetchLink to="/settings/listen-together" className="ui-btn ui-btn-secondary ui-btn-sm">
          Open Room
        </PrefetchLink>
      </div>
    </div>
  );
}

/** What a category says when the feed has nothing of it yet. */
function EmptyCategory({ category }: { category: HomeCategory }) {
  return (
    <div className="ui-page my-14 flex flex-col items-center gap-3 text-center">
      <p className="max-w-[420px] text-[13px] leading-relaxed text-secondary">
        {category === 'playlist'
          ? 'No playlists in this feed yet. Your own are always in Library.'
          : 'Nothing here is a track list yet. Follow a few artists or play something, and it will collect here.'}
      </p>
      <PrefetchLink to="/library/playlists" className="ui-btn ui-btn-secondary ui-btn-sm">
        Open Library
      </PrefetchLink>
    </div>
  );
}

export default function HomePage() {
  const { missing } = useYouTubeReady();
  const home = useHome();
  const recent = useRecentlyPlayed();
  const sentinel = useRef<HTMLDivElement>(null);
  // The rail is the page's top navigation, and its categories filter the feed
  // the page already has rather than opening anything new.
  const [category, setCategory] = useState<HomeCategory>('all');

  useEffect(() => {
    const el = sentinel.current;
    if (!el || !home.hasNextPage || home.isFetchNextPageError) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !home.isFetchingNextPage) void home.fetchNextPage();
      },
      { root: document.getElementById('scrollable-page'), rootMargin: '600px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [home.hasNextPage, home.isFetchingNextPage, home.isFetchNextPageError, home.fetchNextPage]);

  if (missing) {
    return (
      <>
        <CategoryRail selected={category} onSelect={setCategory} />
        <PageHeader title="Home" />
        <NeedsExtension />
      </>
    );
  }

  if (home.isError && !home.data) {
    return (
      <>
        <CategoryRail selected={category} onSelect={setCategory} />
        <PageHeader title="Home" />
        <LoadError error={home.error} onRetry={() => void home.refetch()} />
      </>
    );
  }

  // The rail is Home's chrome, not its content: it is drawn over the skeleton
  // too, so the page never loses its navigation while the feed is loading.
  if (!home.data) {
    return (
      <>
        <CategoryRail selected={category} onSelect={setCategory} />
        <HomeSkeleton />
      </>
    );
  }

  const shelves = home.data.pages
    .flatMap((page) => page.data)
    .filter((shelf) => !(recent.length > 0 && shelf.title.trim().toLowerCase() === RECENT_TITLE.toLowerCase()));

  // Music is the feed's own track lists; Playlist is the shelves that carry
  // playlists. Both are real shelves, filtered — nothing is generated.
  const visible =
    category === 'all'
      ? shelves
      : category === 'music'
        ? shelves.filter(
            (shelf) =>
              shelf.layout === 'tracks' ||
              shelf.items.every((item) => item.kind === 'song' || item.kind === 'video'),
          )
        : shelves.filter((shelf) =>
            shelf.items.some((item) => item.kind === 'playlist' || item.kind === 'spotify-playlist'),
          );

  return (
    <>
      <CategoryRail selected={category} onSelect={setCategory} />
      <PageHeader title="Home" />
      {category === 'all' && recent.length > 0 && <QuickAccessRail tracks={recent} />}
      {category === 'all' && <ListenTogetherBanner />}
      {category !== 'all' && visible.length === 0 ? (
        <EmptyCategory category={category} />
      ) : (
        <Shelves shelves={visible} />
      )}
      <div ref={sentinel} />
      {category === 'all' && home.isFetchingNextPage && <ShelfSkeleton kind="square" />}
      {category === 'all' && home.isFetchNextPageError && (
        <LoadMoreError onRetry={() => void home.fetchNextPage()} />
      )}
    </>
  );
}
