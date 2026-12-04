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
const RECENT_LIMIT = 20;
const RECENT_SOURCE = { title: RECENT_TITLE, type: 'home' as const };

function useRecentlyPlayed(): Track[] {
  const history = useLibrary('recent');
  const first = history.data?.pages[0]?.data.tracks ?? [];
  const seen = new Set<string>();
  return first.filter((t) => !seen.has(t.videoId) && seen.add(t.videoId)).slice(0, RECENT_LIMIT);
}

/**
 * Jump Back In, v4.2: a horizontal rail of compact cards rather than a grid.
 *
 * The card is the phone's quick-access card — small square cover, title and
 * artist beside it, one flat #242424 surface, an 8px corner and a hover play
 * pill. The rail holds more than the grid did and scrolls, so the section no
 * longer pushes the rest of Home down the page.
 */
function QuickAccessRail({ tracks }: { tracks: Track[] }) {
  const heroItems = tracks.slice(0, 10);
  if (heroItems.length === 0) return null;

  return (
    <section className="mt-2 mb-7" aria-label="Jump Back In">
      <div className="mx-(--body-gutter) mb-3 flex items-center justify-between">
        <h2 className="text-[22px] font-bold tracking-tight text-white">Jump Back In</h2>
        <PrefetchLink
          to="/library/recent"
          className="text-[13px] font-bold text-secondary transition-colors hover:text-primary"
        >
          Show all
        </PrefetchLink>
      </div>

      <ul className="flex gap-3 overflow-x-auto px-(--body-gutter) pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {heroItems.map((track, idx) => {
          const artistName = track.artists.map((a) => a.name).join(', ') || 'Unknown Artist';
          return (
            <li key={track.videoId} className="w-[208px] shrink-0">
              <div
                tabIndex={0}
                role="button"
                className="group relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-[8px] bg-[#242424] pr-3 transition-colors hover:bg-[#303030] focus-visible:ring-2 focus-visible:ring-key focus-visible:outline-hidden"
                onClick={() => playList(tracks, idx, { source: RECENT_SOURCE })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playList(tracks, idx, { source: RECENT_SOURCE });
                  }
                }}
              >
                <div className="relative size-14 shrink-0 overflow-hidden">
                  <Artwork src={track.thumbnail} displayWidth={56} className="size-full object-cover" />
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-center">
                  <span className="truncate text-[13.5px] font-bold text-white">{track.title}</span>
                  <span className="truncate text-[12px] text-secondary">{artistName}</span>
                </div>

                <button
                  type="button"
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-key text-white opacity-0 shadow-lg transition-all duration-200 group-hover:opacity-100 hover:scale-105 active:scale-95"
                  aria-label={`Play ${track.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    playTrack(track, undefined, RECENT_SOURCE);
                  }}
                >
                  <Play size={16} fill="currentColor" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * Spotify-style Listen Together Room Banner
 */
function ListenTogetherBanner() {
  return (
    <div className="mx-(--body-gutter) mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[8px] bg-[#242424] p-4">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-full bg-key/20 text-key">
          <Radio size={22} />
        </span>
        <div className="flex flex-col">
          <span className="text-[15px] font-bold text-white">Listen Together</span>
          <span className="text-[13px] text-secondary">
            Sync playback in real-time with friends in a shared listening room.
          </span>
        </div>
      </div>
      <PrefetchLink
        to="/settings/listen-together"
        className="rounded-[6px] bg-white px-4 py-1.5 text-[13px] font-bold text-black transition-transform hover:scale-102 active:scale-98"
      >
        Open Room
      </PrefetchLink>
    </div>
  );
}

/** What a category says when the feed has nothing of it yet. */
function EmptyCategory({ category }: { category: HomeCategory }) {
  return (
    <div className="mx-(--body-gutter) my-14 flex flex-col items-center gap-3 text-center">
      <p className="max-w-[420px] text-[14px] leading-relaxed text-secondary">
        {category === 'playlist'
          ? 'No playlists in this feed yet. Your own are always in Library.'
          : 'Nothing here is a track list yet. Follow a few artists or play something, and it will collect here.'}
      </p>
      <PrefetchLink
        to="/library/playlists"
        className="rounded-[6px] bg-white px-4 py-1.5 text-[13px] font-bold text-black transition-transform hover:scale-102 active:scale-98"
      >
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
  // v4.2: the rail is the page's top navigation, and its categories filter the
  // feed the page already has rather than opening anything new.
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
      <PageHeader title="Good day" />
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
