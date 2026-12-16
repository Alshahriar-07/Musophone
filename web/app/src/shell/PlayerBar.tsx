import { Maximize2, PictureInPicture2 } from 'lucide-react';
import {
  BackwardIcon,
  ForwardIcon,
  LyricsActiveIcon,
  LyricsIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
  UpNextIcon,
} from '@/components/icons/Transport';
import { FavoriteButton } from '@/components/music/FavoriteButton';
import { TrackMenu } from '@/components/music/TrackMenu';
import { toggleFloatingPlayer, useFloatingPlayer } from '@/floating/controller';
import { usePlayer } from '@/state/player';
import { useUi } from '@/state/ui';
import { LiquidGlass } from './LiquidGlass';
import { MixWindowHighlight } from './NerdStats';
import { useScrubber } from './useScrubber';
import { VolumeControl } from './VolumeControl';

const transportButton =
  'relative grid size-7 place-items-center rounded-full text-white transition-[background-color,transform] duration-150 hover:bg-white/10 active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent';
const toolButton = 'ui-icon-btn size-6 !text-white/80 aria-pressed:!text-key';

/** A small accent dot under Shuffle / Repeat while the mode is on. */
function ActiveDot({ active }: { active: boolean }) {
  return (
    <span
      className={`pointer-events-none absolute -bottom-0.5 left-1/2 size-1 -translate-x-1/2 rounded-full bg-key transition-opacity duration-150 ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
      aria-hidden="true"
    />
  );
}

/** The seek line, with the elapsed and remaining time on either side. */
function SeekBar() {
  const { bar, elapsed, remaining, dragging, handlers } = useScrubber();
  const time = 'min-w-7 text-[9px] leading-none tabular-nums text-white/70 opacity-0 transition-opacity group-hover/scrub:opacity-100';
  return (
    <div className="group/scrub flex w-full items-center gap-2">
      <span ref={elapsed} className={time}>
        0:00
      </span>
      <div
        className="relative flex h-2 flex-1 cursor-pointer touch-none items-center"
        data-scrubber
        data-dragging={dragging || undefined}
        {...handlers}
      >
        {/* The scrubber writes --progress on this element; fill and thumb read it. */}
        <div ref={bar} className="relative h-0.5 w-full rounded-full bg-white/25 group-hover/scrub:h-1 [--progress:0]">
          <div className="relative size-full origin-left scale-x-(--progress) overflow-hidden rounded-full bg-white">
            <MixWindowHighlight />
          </div>
          <span
            className="pointer-events-none absolute top-1/2 left-[calc(var(--progress)*100%)] size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 shadow group-hover/scrub:opacity-100"
            aria-hidden="true"
          />
        </div>
      </div>
      <span ref={remaining} className={`${time} text-right`}>
        0:00
      </span>
    </div>
  );
}

/** The artist line, whether the track carries a string or a list of artists. */
function artistLine(track: unknown): string {
  const t = track as { artists?: unknown; artist?: unknown } | null;
  const value = t?.artists ?? t?.artist;
  const list = Array.isArray(value) ? value : [value];
  return list
    .map((a) => (typeof a === 'string' ? a : (a as { name?: string } | undefined)?.name))
    .filter(Boolean)
    .join(', ');
}

/** The floating glass card: transport on the left, the track in the centre, tools on the right. */
export function PlayerBar() {
  const sidePanel = useUi((s) => s.sidePanel);
  const toggleSidePanel = useUi((s) => s.toggleSidePanel);
  const openFullScreen = useUi((s) => s.setFullScreen);
  const hasTrack = usePlayer((s) => s.nowPlaying !== null);
  const videoId = usePlayer((s) => s.nowPlaying?.videoId ?? null);
  const track = usePlayer((s) => {
    const entry = s.queue[s.index]?.track;
    return entry && entry.videoId === s.nowPlaying?.videoId ? entry : null;
  });
  const playing = usePlayer((s) => s.status === 'playing' || s.status === 'buffering');
  const artworkUrl = usePlayer((s) => s.nowPlaying?.artworkUrl ?? null);
  const hasNext = usePlayer((s) => s.index + 1 < s.queue.length || s.repeat !== 'off' || (s.autoplay && s.index >= 0));
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const { togglePlay, next, previous, toggleShuffle, cycleRepeat } = usePlayer.getState();
  const floating = useFloatingPlayer();
  const floatingLabel = floating.backend
    ? 'Close floating player'
    : floating.supported
      ? 'Open floating player'
      : 'Open compact floating player';
  const floatingTitle = floating.backend
    ? 'Close floating player'
    : floating.supported
      ? 'Floating player'
      : 'Floating player (compact window — Picture-in-Picture is not supported in this browser)';

  // The card is laid over the page foot, not placed in the shell's flow: the
  // rail and the sheet keep the full height of the window behind it. It sits
  // inside the content column, so it centres over the page even as the rail
  // collapses, and the page's own bottom padding lets the last rows scroll
  // clear of it.
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-5 z-30 flex justify-center px-4">
      <div className="pointer-events-auto w-[min(720px,100%)]" role="region" aria-label="Player">
        <LiquidGlass className="flex h-[60px] items-center gap-4 px-4 text-white max-sm:gap-2">
          {/* Transport */}
          <div className="flex shrink-0 items-center max-sm:order-2">
            <button
              className={`${transportButton} aria-pressed:!text-key max-sm:hidden`}
              aria-label="Shuffle"
              aria-pressed={shuffle}
              title="Shuffle"
              onClick={toggleShuffle}
            >
              <ShuffleIcon size={14} />
              <ActiveDot active={shuffle} />
            </button>
            <button
              className={`${transportButton}`}
              disabled={!hasTrack}
              aria-label="Previous"
              title="Previous"
              onClick={previous}
            >
              <BackwardIcon size={17} />
            </button>
            <button
              className={transportButton}
              disabled={!hasTrack}
              aria-label={playing ? 'Pause' : 'Play'}
              title={playing ? 'Pause' : 'Play'}
              onClick={togglePlay}
            >
              {playing ? <PauseIcon size={19} /> : <PlayIcon size={19} />}
            </button>
            <button className={transportButton} disabled={!hasTrack || !hasNext} aria-label="Next" title="Next" onClick={next}>
              <ForwardIcon size={17} />
            </button>
            <button
              className={`${transportButton} aria-pressed:!text-key max-sm:hidden`}
              aria-label={repeat === 'one' ? 'Repeat one' : repeat === 'all' ? 'Repeat all' : 'Repeat'}
              aria-pressed={repeat !== 'off'}
              title="Repeat"
              onClick={cycleRepeat}
            >
              {repeat === 'one' ? <RepeatOneIcon size={14} /> : <RepeatIcon size={14} />}
              <ActiveDot active={repeat !== 'off'} />
            </button>
          </div>

          {/* What is playing, with the seek line along its foot */}
          <div className="relative flex h-full min-w-0 flex-1 items-center gap-2.5 max-sm:order-1">
            <div className="size-10 shrink-0 overflow-hidden rounded-lg bg-white/10">
              {artworkUrl && <img src={artworkUrl} alt="" className="size-full object-cover" />}
            </div>

            <div className="min-w-0 flex-1 pb-1">
              <p className="truncate text-[13px] font-semibold leading-tight">
                {track?.title ?? (hasTrack ? '' : 'Not playing')}
              </p>
              <p className="truncate text-[11px] text-white/65">{artistLine(track)}</p>
            </div>
            <div className="flex shrink-0 items-center max-md:hidden">
              {hasTrack && <FavoriteButton videoId={videoId} className={toolButton} size={15} />}
              {track && <TrackMenu track={track} className={toolButton} placement="above-start" />}
            </div>
            <div className="absolute inset-x-0 bottom-0">
              <SeekBar />
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-0.5 max-sm:hidden max-sm:order-3">
            <button
              className={toolButton}
              aria-label="Lyrics"
              title="Lyrics"
              aria-pressed={sidePanel === 'lyrics'}
              onClick={() => toggleSidePanel('lyrics')}
            >
              {sidePanel === 'lyrics' ? <LyricsActiveIcon size={14} /> : <LyricsIcon size={14} />}
            </button>
            <button
              className={toolButton}
              aria-label="Up Next"
              title="Up Next"
              aria-pressed={sidePanel === 'up-next'}
              onClick={() => toggleSidePanel('up-next')}
            >
              <UpNextIcon size={14} />
            </button>
            <div className="max-sm:hidden">
              <VolumeControl iconSize={14} />
            </div>
            <button
              className={toolButton}
              aria-label={floatingLabel}
              title={floatingTitle}
              aria-pressed={floating.backend !== null}
              onClick={() => toggleFloatingPlayer()}
            >
              <PictureInPicture2 size={14} />
            </button>
            <button
              className={`${toolButton} max-sm:hidden`}
              aria-label="Open full screen player"
              title="Full screen player"
              onClick={() => openFullScreen(true)}
            >
              <Maximize2 size={13} />
            </button>
          </div>
        </LiquidGlass>
      </div>
    </div>
  );
}
