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
function CardPlayButton({ item, size = 36 }: { item: MusicItem; size?: number }) {
  return (
    <button
      className="absolute right-2.5 bottom-2.5 grid translate-y-1.5 place-items-center rounded-full bg-action text-action-ink opacity-0 shadow-[0_6px_18px_rgb(0_0_0/0.45)] transition-[opacity,transform] duration-200 ease-out group-hover/card:translate-y-0 group-hover/card:opacity-100 focus-visible:translate-y-0 focus-visible:opacity-100 active:scale-95"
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
    return <span className="line-clamp-1 text-[12px] leading-[16px] text-secondary">{item.subtitle}</span>;
  }
  return (
    <span className="line-clamp-1 text-[12px] leading-[16px] text-secondary">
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
  const cardClass =
    'ui-card group/card flex min-w-0 cursor-pointer flex-col p-2.5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-key/60';

  const body = (
    <>
      <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-[7px] bg-inset">
        <Artwork
          src={item.thumbnail}
          displayWidth={220}
          className="size-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.02]"
        />
        {playable && <CardPlayButton item={item} />}
      </div>

      <div className="flex min-w-0 flex-col gap-0.5 px-0.5 pb-0.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate text-[13px] font-semibold tracking-[-0.005em] text-primary">{item.title}</span>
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
      className="ui-card group/card flex min-w-0 cursor-pointer flex-col p-2.5"
      onClick={() => playTrack(item)}
    >
      <div className="relative mb-3 aspect-square w-full overflow-hidden rounded-full bg-inset">
        <Artwork
          src={item.thumbnail}
          displayWidth={200}
          className="size-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.02]"
        />
        <CardPlayButton item={item} size={34} />
      </div>
      <div className="flex min-w-0 flex-col items-center gap-0.5 px-1 pb-0.5 text-center">
        {href ? (
          <PrefetchLink to={href} className="w-full truncate text-[13px] font-semibold text-primary hover:underline">
            {item.title}
          </PrefetchLink>
        ) : (
          <span className="w-full truncate text-[13px] font-semibold text-primary">{item.title}</span>
        )}
        <span className="text-[11.5px] text-secondary">Artist</span>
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
      className="group/row flex cursor-pointer select-none items-center gap-2.5 rounded-[8px] px-2 py-1.5 transition-colors hover:bg-hover"
      onClick={handlePlay}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handlePlay();
        }
      }}
    >
      <div className="relative size-9 shrink-0 overflow-hidden rounded-[5px] bg-inset">
        <Artwork src={item.thumbnail} displayWidth={44} className="size-full object-cover" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[12.5px] font-medium leading-[16px] text-primary">{item.title}</span>
        <span className="truncate text-[11.5px] leading-[15px] text-secondary">{item.subtitle}</span>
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
      className="ui-card group/card flex min-w-0 cursor-pointer flex-col p-2.5"
      onClick={() => playTrack(item)}
    >
      <div className="relative mb-3 aspect-video w-full overflow-hidden rounded-[7px] bg-inset">
        <Artwork
          src={item.thumbnail}
          displayWidth={300}
          aspect={16 / 9}
          className="size-full object-cover transition-transform duration-500 ease-out group-hover/card:scale-[1.02]"
        />
        <CardPlayButton item={item} />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5 px-0.5 pb-0.5">
        <span className="truncate text-[13px] font-semibold text-primary">{item.title}</span>
        <Byline item={item} />
      </div>
    </div>
  );
}
