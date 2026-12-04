import { Maximize2 } from 'lucide-react';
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
import { usePlayer } from '@/state/player';
import { useUi } from '@/state/ui';
import { Lcd } from './Lcd';
import { MixWindowHighlight } from './NerdStats';
import { useArtworkTint } from './useArtworkTint';
import { useScrubber } from './useScrubber';
import { VolumeControl } from './VolumeControl';

const transportButton =
  'grid size-8 place-items-center rounded-full text-secondary transition-colors hover:text-primary active:scale-95 disabled:opacity-30 disabled:hover:text-secondary';

/**
 * The seek line: 3px at rest, 4px under the pointer, with the accent showing
 * the played part. Times sit at the two ends in tabular figures.
 */
function SeekBar() {
  const { bar, elapsed, remaining, dragging, handlers } = useScrubber();
  return (
    <div className="group/scrub flex w-full max-w-[520px] items-center gap-2.5 max-sm:hidden">
      <span ref={elapsed} className="w-9 text-right text-[11px] tabular-nums text-tertiary">
        0:00
      </span>
      <div className="relative flex h-3 flex-1 cursor-pointer touch-none items-center" data-scrubber data-dragging={dragging || undefined} {...handlers}>
        <div className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/[0.13] transition-[height] duration-150 group-hover/scrub:h-1">
          <MixWindowHighlight />
          <div
            ref={bar}
            className="relative size-full origin-left scale-x-(--progress) rounded-full bg-primary [--progress:0]"
          />
        </div>
      </div>
      <span ref={remaining} className="w-9 text-left text-[11px] tabular-nums text-tertiary">
        0:00
      </span>
    </div>
  );
}

/**
 * The dock: what is playing on the left, the transport and the seek line in
 * the middle, the listening tools on the right. One charcoal pane, one
 * hairline, no glass: the artwork provides the colour.
 */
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
  const tint = useArtworkTint(artworkUrl);
  const hasNext = usePlayer((s) => s.index + 1 < s.queue.length || s.repeat !== 'off' || (s.autoplay && s.index >= 0));
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const { togglePlay, next, previous, toggleShuffle, cycleRepeat } = usePlayer.getState();

  return (
    <div
      className="relative flex h-full w-full items-center justify-between gap-4 overflow-hidden rounded-[14px] border border-hairline bg-panel px-4 shadow-dock max-sm:gap-2 max-sm:rounded-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-3"
      role="region"
      aria-label="Player"
    >
      {/* A whisper of the cover's own light at the leading edge. */}
      {tint && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 opacity-[0.14]"
          style={{ backgroundImage: `linear-gradient(90deg, ${tint}, transparent 78%)` }}
          aria-hidden="true"
        />
      )}

      {/* What is playing */}
      <div className="relative flex min-w-[180px] max-w-[30%] items-center gap-2 max-md:max-w-[40%]">
        <Lcd />
        {hasTrack && (
          <div className="flex items-center gap-0.5 max-md:hidden">
            <FavoriteButton videoId={videoId} className="ui-icon-btn size-8" />
            {track && <TrackMenu track={track} className="ui-icon-btn size-8" placement="above-start" />}
          </div>
        )}
      </div>

      {/* Transport */}
      <div className="flex max-w-[46%] flex-1 flex-col items-center justify-center gap-1.5 max-sm:max-w-none max-sm:flex-none">
        <div className="flex items-center gap-3.5 max-sm:gap-2">
          <button className={`${transportButton} max-sm:hidden aria-pressed:text-key`} aria-label="Shuffle" aria-pressed={shuffle} title="Shuffle" onClick={toggleShuffle}>
            <ShuffleIcon size={15} />
          </button>
          <button className={transportButton} disabled={!hasTrack} aria-label="Previous" title="Previous" onClick={previous}>
            <BackwardIcon size={17} />
          </button>
          <button
            className="grid size-9 place-items-center rounded-full bg-action text-action-ink transition-transform hover:scale-[1.04] active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
            disabled={!hasTrack}
            aria-label={playing ? 'Pause' : 'Play'}
            title={playing ? 'Pause' : 'Play'}
            onClick={togglePlay}
          >
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          <button className={transportButton} disabled={!hasTrack || !hasNext} aria-label="Next" title="Next" onClick={next}>
            <ForwardIcon size={17} />
          </button>
          <button
            className={`${transportButton} max-sm:hidden aria-pressed:text-key`}
            aria-label={repeat === 'one' ? 'Repeat one' : repeat === 'all' ? 'Repeat all' : 'Repeat'}
            aria-pressed={repeat !== 'off'}
            title="Repeat"
            onClick={cycleRepeat}
          >
            {repeat === 'one' ? <RepeatOneIcon size={15} /> : <RepeatIcon size={15} />}
          </button>
        </div>
        <SeekBar />
      </div>

      {/* Listening tools */}
      <div className="relative flex min-w-[170px] max-w-[30%] items-center justify-end gap-0.5 text-secondary">
        <button
          className="ui-icon-btn size-8 aria-pressed:text-key"
          aria-label="Lyrics"
          title="Lyrics"
          aria-pressed={sidePanel === 'lyrics'}
          onClick={() => toggleSidePanel('lyrics')}
        >
          {sidePanel === 'lyrics' ? <LyricsActiveIcon size={17} /> : <LyricsIcon size={17} />}
        </button>
        <button
          className="ui-icon-btn size-8 aria-pressed:text-key"
          aria-label="Up Next"
          title="Up Next"
          aria-pressed={sidePanel === 'up-next'}
          onClick={() => toggleSidePanel('up-next')}
        >
          <UpNextIcon size={17} />
        </button>
        <VolumeControl className="ui-icon-btn size-8 max-sm:hidden" iconSize={17} />
        <button
          className="ui-icon-btn size-8 max-sm:hidden"
          aria-label="Open full screen player"
          title="Full screen player"
          onClick={() => openFullScreen(true)}
        >
          <Maximize2 size={15} />
        </button>
      </div>
    </div>
  );
}
