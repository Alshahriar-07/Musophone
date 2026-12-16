import { Play } from 'lucide-react';
import { PrefetchLink } from '@/components/PrefetchLink';
import type { MusicItem } from '@/data/music/types';
import { Artwork } from './Artwork';
import { ExplicitBadge } from './ExplicitBadge';
import { artistHref, hrefFor } from './links';
import { playTrack } from './play';
import { TrackMenu } from './TrackMenu';

const isPlayable = (item: MusicItem) => item.kind === 'song' || item.kind === 'video';

/**
 * The one play control on a card: a white disc that rises 4px from the
 * artwork's lower-right corner on hover. It never moves with the page.
 */
function CardPlayButton({ item, size = 40 }: { item: MusicItem; size?: number }) {
  return (
    <button
      className="absolute right-2.5 bottom-2.5 z-3 grid translate-y-1.5 scale-95 place-items-center rounded-full bg-action text-action-ink opacity-0 shadow-[0_8px_18px_rgb(0_0_0/0.5)] transition-[opacity,transform] duration-200 ease-out group-hover/card:translate-y-0 group-hover/card:scale-100 group-hover/card:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 active:scale-95"
      style={{ width: size, height: size }}
      aria-label={`Play ${item.title}`}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        playTrack(item);
      }}
    >
      <Play size={size * 0.42} fill="currentColor" />
    </button>
  );
}

/** Artist names as links where YouTube links them */
function Byline({ item }: { item: MusicItem }) {
  const linked = item.artists.some((a) => a.id);
  if (!linked || item.kind === 'album' || item.kind === 'playlist') {
    return <span className="ui-meta line-clamp-1">{item.subtitle}</span>;
  }
  return (
    <span className="ui-meta line-clamp-1">
      {item.artists.map((artist, i) => {
        const href = artistHref(artist.id);
        return (
          <span key={`${artist.name}-${i}`}>
            {i > 0 && ', '}
            {href ? (
              <PrefetchLink to={href} className="transition-colors hover:text-primary hover:underline">
                {artist.name}
              </PrefetchLink>
            ) : (
              artist.name
            )}
          </span>
        );
      })}
    </span>
  );
}

/**
 * The square album / playlist card: artwork on a charcoal card, title and
 * credit beneath, a white play disc on hover. One radius, one hover lift.
 */
export function SquareLockup({ item }: { item: MusicItem }) {
  const href = hrefFor(item);
  const playable = isPlayable(item);
  const cardClass = 'editorial-card group/card focus-visible:outline-hidden';

  const body = (
    <>
      <div className="editorial-card__art aspect-square w-full">
        <Artwork
          src={item.thumbnail}
          displayWidth={220}
          className="size-full object-cover transition-transform duration-300 ease-out group-hover/card:scale-[1.025]"
        />
        {playable && <CardPlayButton item={item} size={34} />}
      </div>

      <div className="editorial-card__caption">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="ui-card-title truncate">{item.title}</span>
          {item.explicit && <ExplicitBadge size={10} />}
        </div>
        <Byline item={item} />
      </div>
    </>
  );

  // Albums and playlists navigate as one card: cover, title and empty space are
  // all part of the same link. Songs and videos keep the play surface instead.
  if (href && !playable) {
    return (
      <PrefetchLink
        to={href}
        className={cardClass}
        onKeyDown={(e) => {
          if (e.key === ' ') {
            e.preventDefault();
            e.currentTarget.click();
          }
        }}
      >
        {body}
      </PrefetchLink>
    );
  }

  return (
    <div
      tabIndex={0}
      role="button"
      className={cardClass}
      onClick={() => {
        if (playable) playTrack(item);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          if (playable) playTrack(item);
        }
      }}
    >
      {body}
    </div>
  );
}

/** The artist card: a circular portrait on the same surface. */
export function CircleLockup({ item }: { item: MusicItem }) {
  const href = hrefFor(item);
  return (
    <div
      className="editorial-card group/card"
      onClick={() => playTrack(item)}
    >
      <div className="editorial-card__art aspect-square w-full rounded-full!">
        <Artwork
          src={item.thumbnail}
          displayWidth={180}
          className="size-full object-cover transition-transform duration-300 ease-out group-hover/card:scale-[1.025]"
        />
        <CardPlayButton item={item} size={32} />
      </div>
      <div className="editorial-card__caption items-center text-center">
        {href ? (
          <PrefetchLink to={href} className="ui-card-title w-full truncate hover:underline">
            {item.title}
          </PrefetchLink>
        ) : (
          <span className="ui-card-title w-full truncate">{item.title}</span>
        )}
        <span className="ui-meta">Artist</span>
      </div>
    </div>
  );
}

/** A track in a shelf's four-row list: artwork, title, credit. */
export function TrackLockup({ item, onPlay }: { item: MusicItem; onPlay?: () => void }) {
  const handlePlay = () => {
    if (onPlay) onPlay();
    else playTrack(item);
  };

  return (
    <div
      tabIndex={0}
      role="button"
      className="group/row flex cursor-pointer select-none items-center gap-3 rounded-[8px] px-2 py-1.5 transition-colors duration-150 hover:bg-hover focus-visible:bg-hover"
      onClick={handlePlay}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePlay();
        }
      }}
    >
      <div className="relative size-10 shrink-0 overflow-hidden rounded-[6px] bg-inset shadow-[0_4px_12px_-6px_rgb(0_0_0/0.7)]">
        <Artwork src={item.thumbnail} displayWidth={40} className="size-full object-cover" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-px">
        <span className="truncate text-[13px] font-medium leading-[18px] tracking-[-0.005em] text-primary">{item.title}</span>
        <span className="ui-meta truncate">{item.subtitle}</span>
      </div>
      <Play
        size={13}
        fill="currentColor"
        className="shrink-0 text-secondary opacity-0 transition-opacity group-hover/row:opacity-100"
        aria-hidden="true"
      />
    </div>
  );
}

/** A video card at 16:9 on the same surface. */
export function VideoLockup({ item }: { item: MusicItem }) {
  return (
    <div
      className="editorial-card group/card"
      onClick={() => playTrack(item)}
    >
      <div className="editorial-card__art aspect-video w-full">
        <Artwork
          src={item.thumbnail}
          displayWidth={240}
          aspect={16 / 9}
          className="size-full object-cover transition-transform duration-300 ease-out group-hover/card:scale-[1.025]"
        />
        <CardPlayButton item={item} />
      </div>
      <div className="editorial-card__caption">
        <span className="ui-card-title truncate">{item.title}</span>
        <Byline item={item} />
      </div>
    </div>
  );
}
