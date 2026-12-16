import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Play, Radio } from 'lucide-react';
import { CategoryRail, type HomeCategory } from '@/components/music/CategoryRail';
import { PageHeader } from '@/components/PageHeader';
import { PrefetchLink } from '@/components/PrefetchLink';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Artwork } from '@/components/music/Artwork';
import { ExplicitBadge } from '@/components/music/ExplicitBadge';
import { Shelves } from '@/components/music/ShelfView';
import { LoadError, LoadMoreError, NeedsExtension } from '@/components/music/States';
import { browseHref, hrefFor } from '@/components/music/links';
import { playList, playTrack } from '@/components/music/play';
import { useHome, useLibrary, useYouTubeReady } from '@/data/music/queries';
import type { MusicItem, Shelf, Track } from '@/data/music/types';
import { HomeSkeleton } from '@/skeletons/PageSkeletons';
import { ShelfSkeleton } from '@/skeletons/ShelfSkeleton';

const RECENT_TITLE = 'Recently Played';
const RECENT_LIMIT = 12;
const JUMP_BACK_LIMIT = 8;
const RECENT_SOURCE = { title: RECENT_TITLE, type: 'home' as const };

const isPlayable = (item: MusicItem) => item.kind === 'song' || item.kind === 'video';

function useRecentlyPlayed(): Track[] {
  const history = useLibrary('recent');
  const first = history.data?.pages[0]?.data.tracks ?? [];
  const seen = new Set<string>();
  return first.filter((t) => !seen.has(t.videoId) && seen.add(t.videoId)).slice(0, RECENT_LIMIT);
}

function greetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function itemArtist(item: MusicItem): string {
  const names = item.artists.map((a) => a.name).filter(Boolean);
  return names.length > 0 ? names.join(', ') : item.subtitle;
}

/**
 * A compact featured recommendation: a 164px cover beside its title, credit
 * and one play action. It reads as the page's lead item, not as a banner.
 */
function FeaturedHero({ shelf, item }: { shelf: Shelf; item: MusicItem }) {
  const href = hrefFor(item);
  const playable = isPlayable(item);
  const seeAll = shelf.seeAll ? browseHref(shelf.seeAll) : null;

  return (
    <section className="ui-page mb-6" aria-label="Featured">
      <div className="feature-hero relative flex flex-col gap-4 overflow-hidden rounded-[14px] border border-hairline bg-panel/50 p-4 backdrop-blur-xl sm:flex-row sm:items-center sm:gap-5">
        <div className="relative size-32 shrink-0 overflow-hidden rounded-[10px] shadow-[var(--shadow-artwork)] sm:size-[164px]">
          <Artwork src={item.thumbnail} displayWidth={164} radius="10px" className="size-full" eager />
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center justify-between gap-3">
            <span className="truncate text-[12px] leading-[16px] font-medium tracking-[0.005em] text-secondary">
              {shelf.title}
            </span>
            {seeAll && (
              <PrefetchLink to={seeAll} className="ui-link-quiet shrink-0">
                See all
              </PrefetchLink>
            )}
          </div>

          <h2 className="mt-1 flex flex-wrap items-center gap-2 text-[clamp(20px,1.8vw,25px)] leading-[1.16] font-bold tracking-[-0.028em] text-primary [font-family:var(--font-display)]">
            <span className="line-clamp-1">{item.title}</span>
            {item.explicit && <ExplicitBadge size={12} />}
          </h2>

          <p className="mt-1 line-clamp-1 text-[13px] leading-[19px] text-secondary">{itemArtist(item)}</p>
          {shelf.strapline && (
            <p className="mt-0.5 hidden max-w-[64ch] text-[12.5px] leading-[18px] text-tertiary sm:line-clamp-1">
              {shelf.strapline}
            </p>
          )}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {playable && (
              <button
                type="button"
                className="ui-btn ui-btn-primary h-8 gap-1.5 px-3.5 text-[12.5px]"
                onClick={() => playTrack(item)}
              >
                <Play size={13} fill="currentColor" />
                <span>Play</span>
              </button>
            )}
            {href && !playable && (
              <PrefetchLink to={href} className="ui-btn ui-btn-primary h-8 gap-1.5 px-3.5 text-[12.5px]">
                Open
                <ArrowUpRight size={13} />
              </PrefetchLink>
            )}
            {playable && href && (
              <PrefetchLink to={href} className="ui-link-quiet ml-1">
                View
              </PrefetchLink>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * Jump Back In: a balanced grid of compact horizontal cards. The artwork stays
 * at 56px, so a remembered thumbnail is shown at its own resolution and several
 * songs are visible without scrolling.
 */
function QuickAccessRail({ tracks }: { tracks: Track[] }) {
  const items = tracks.slice(0, JUMP_BACK_LIMIT);
  if (items.length === 0) return null;

  return (
    <section className="ui-page mb-6" aria-label="Jump Back In">
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <h2 className="ui-section-title">Jump Back In</h2>
        <PrefetchLink to="/library/recent" className="ui-link-quiet">
          Show all
        </PrefetchLink>
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 min-[1260px]:grid-cols-4">
        {items.map((track, i) => {
          const artistName = track.artists.map((a) => a.name).join(', ') || 'Unknown Artist';
          return (
            <li key={track.videoId}>
              <div
                tabIndex={0}
                role="button"
                className="group flex h-16 cursor-pointer items-center gap-3 rounded-[10px] border border-hairline/70 bg-panel/35 p-2 pr-2.5 transition-colors duration-150 hover:border-hairline-strong hover:bg-hover focus-visible:border-hairline-strong focus-visible:bg-hover focus-visible:outline-hidden"
                onClick={() => playList(tracks, i, { source: RECENT_SOURCE })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playList(tracks, i, { source: RECENT_SOURCE });
                  }
                }}
              >
                <div className="size-12 shrink-0 overflow-hidden rounded-[6px] bg-inset shadow-[0_4px_10px_-6px_rgb(0_0_0/0.8)]">
                  <Artwork
                    src={track.thumbnail}
                    displayWidth={48}
                    className="size-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-[13.5px] leading-[19px] font-medium tracking-[-0.008em] text-primary">
                    {track.title}
                  </span>
                  <span className="ui-meta truncate">{artistName}</span>
                </div>

                <button
                  type="button"
                  className="grid size-8 shrink-0 place-items-center rounded-full text-secondary transition-colors duration-150 group-hover:text-primary hover:bg-panel focus-visible:text-primary focus-visible:outline-hidden"
                  aria-label={`Play ${track.title}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    playTrack(track, undefined, RECENT_SOURCE);
                  }}
                >
                  <Play size={13} fill="currentColor" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A single quiet line for shared listening, sized like a utility row. */
function ListenTogetherBanner() {
  return (
    <section className="ui-page mb-6" aria-label="Listen Together">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-hairline bg-panel/35 px-4 py-2 backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-key-soft text-key">
            <Radio size={15} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="text-[13.5px] leading-[19px] font-semibold tracking-[-0.01em] text-primary">
              Listen Together
            </span>
            <span className="ui-meta truncate">Sync playback with friends in a shared room.</span>
          </div>
        </div>
        <PrefetchLink to="/settings/listen-together" className="ui-btn ui-btn-secondary ui-btn-sm h-7 px-3 text-[12px]">
          Open room
        </PrefetchLink>
      </div>
    </section>
  );
}

/** What a category says when the feed has nothing of it yet. */
function EmptyCategory({ category }: { category: HomeCategory }) {
  return (
    <div className="ui-page my-14 flex flex-col items-center gap-3 text-center">
      <p className="max-w-[420px] text-[13.5px] leading-relaxed text-secondary">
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

  const greeting = greetingForNow();

  if (missing) {
    return (
      <>
        <CategoryRail selected={category} onSelect={setCategory} />
        <PageHeader
          title={greeting}
          subtitle="Your music, picked up where you left it."
          trailing={<ThemeToggle />}
          size="display"
        />
        <NeedsExtension />
      </>
    );
  }

  if (home.isError && !home.data) {
    return (
      <>
        <CategoryRail selected={category} onSelect={setCategory} />
        <PageHeader
          title={greeting}
          subtitle="Your music, picked up where you left it."
          trailing={<ThemeToggle />}
          size="display"
        />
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
        <PageHeader
          title={greeting}
          subtitle="Your music, picked up where you left it."
          trailing={<ThemeToggle />}
          size="display"
        />
        <HomeSkeleton header={false} />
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

  const featureShelf = category === 'all' ? visible.find((shelf) => shelf.items.length > 0) : undefined;
  const featureItem = featureShelf?.items[0];

  return (
    <>
      <CategoryRail selected={category} onSelect={setCategory} />
      <PageHeader
        title={greeting}
        subtitle="Your music, picked up where you left it."
        trailing={<ThemeToggle />}
        size="display"
      />
      {category === 'all' && featureShelf && featureItem && (
        <FeaturedHero shelf={featureShelf} item={featureItem} />
      )}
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
