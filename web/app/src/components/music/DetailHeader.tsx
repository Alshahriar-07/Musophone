import { Check, Plus, Shuffle } from 'lucide-react';
import { useState } from 'react';
import { PrefetchLink } from '@/components/PrefetchLink';
import { PlayIcon } from '@/components/icons/Transport';
import { useSetListSaved, useSignedIn } from '@/data/music/queries';
import type { AppleMotion } from '@/data/apple/motionArt';
import type { HeaderInfo } from '@/data/music/types';
import { Artwork } from './Artwork';
import { ExplicitBadge } from './ExplicitBadge';
import { MotionArtwork } from './MotionArtwork';
import { artistHref } from './links';

interface DetailHeaderProps {
  info: HeaderInfo;
  onPlay: () => void;
  onShuffle: () => void;
  canPlay: boolean;
  /** More actions after the library toggle (a Spotify playlist's Import). */
  extra?: React.ReactNode;
  /** Apple's motion artwork for an album, over the cover once it plays. */
  motion?: AppleMotion | null;
}

/** Play (rectangular primary) and the circular secondary actions beside it. */
export const detailButton = {
  pill: 'ui-btn ui-btn-primary h-8 gap-2 px-4',
  circle:
    'grid size-8 place-items-center rounded-full text-secondary transition-colors hover:bg-hover hover:text-primary disabled:opacity-40',
};

/**
 * Album and playlist header: the cover at a fixed 220px, then the title, the
 * credit and the actions on one baseline. No panel around the artwork, no
 * glow behind it — a cover casts its own shadow.
 */
export function DetailHeader({ info, onPlay, onShuffle, canPlay, extra, motion }: DetailHeaderProps) {
  const [expanded, setExpanded] = useState(false);
  const signedIn = useSignedIn();
  const setSaved = useSetListSaved();
  const library = signedIn ? info.library : null;

  return (
    <header className="ui-page grid grid-cols-[220px_minmax(0,1fr)] items-end gap-x-7 gap-y-6 pt-7 pb-2 max-md:grid-cols-1 max-md:justify-items-center max-md:pt-4">
      <div className="relative w-[220px] self-start overflow-hidden rounded-[8px] shadow-[0_22px_50px_-24px_rgb(0_0_0/0.9)] max-md:w-[min(220px,58vw)] max-md:self-center">
        <Artwork src={info.thumbnail} displayWidth={220} radius="8px" eager />
        {motion && (
          <MotionArtwork
            key={motion.url}
            motion={motion}
            className="absolute inset-0 rounded-[8px] object-cover opacity-0 transition-opacity duration-600 ease-in data-ready:opacity-100"
          />
        )}
      </div>

      <div className="flex min-w-0 flex-col max-md:w-full max-md:items-center max-md:text-center">
        <h1 className="flex items-center gap-2 text-[clamp(26px,2.7vw,36px)] leading-[1.06] font-bold tracking-[-0.035em] text-primary [font-family:var(--font-display)]">
          <span className="min-w-0">{info.title}</span>
          {info.explicit && <ExplicitBadge size={14} />}
        </h1>

        {info.artists.length > 0 && (
          <div className="mt-1.5 text-[clamp(13px,1.2vw,15px)] leading-[1.35] text-secondary">
            {info.artists.map((artist, i) => {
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
          </div>
        )}

        <div className="mt-1 text-[11px] font-medium tracking-[0.01em] text-tertiary">
          {[info.subtitle, info.meta].filter(Boolean).join(' · ')}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-1.5 max-md:justify-center">
          <button className={detailButton.pill} onClick={onPlay} disabled={!canPlay}>
            <PlayIcon size={15} />
            <span>Play</span>
          </button>
          <button className={detailButton.circle} aria-label="Shuffle" title="Shuffle" onClick={onShuffle} disabled={!canPlay}>
            <Shuffle size={15} strokeWidth={2} />
          </button>
          {library && (
            <button
              className={detailButton.circle}
              aria-label={library.saved ? 'Remove from Library' : 'Add to Library'}
              aria-pressed={library.saved}
              title={library.saved ? 'In your library' : 'Add to Library'}
              disabled={setSaved.isPending}
              onClick={() => setSaved.mutate({ playlistId: library.playlistId, saved: !library.saved })}
            >
              {library.saved ? <Check size={15} strokeWidth={2.2} /> : <Plus size={15} strokeWidth={2.2} />}
            </button>
          )}
          {extra}
        </div>

        {info.description && (
          <div className="mt-3.5 flex max-w-[560px] items-end text-[12px] leading-[18px] text-tertiary max-md:justify-center">
            <p className={expanded ? 'min-w-0' : 'min-w-0 line-clamp-3'}>{info.description}</p>
            {!expanded && info.description.length > 180 && (
              <button
                className="shrink-0 ps-1.5 text-[10px] font-semibold tracking-[0.08em] text-secondary hover:text-primary"
                onClick={() => setExpanded(true)}
              >
                MORE
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
