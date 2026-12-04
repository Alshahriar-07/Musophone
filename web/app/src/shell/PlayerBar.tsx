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
  'grid size-7 place-items-center rounded-full text-secondary transition-[color,background-color,transform] duration-150 hover:bg-hover hover:text-primary active:scale-95 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-secondary max-sm:size-8';

/**
 * The seek line: a hairline that grows by one pixel under the pointer. On a
 * phone it lives on the dock's top edge, where it costs no height.
 */
function SeekBar() {
  const { bar, elapsed, remaining, dragging, handlers } = useScrubber();
  return (
    <div className="group/scrub flex w-full max-w-[460px] items-center gap-2.5 max-sm:absolute max-sm:inset-x-0 max-sm:top-0 max-sm:z-10 max-sm:max-w-none max-sm:gap-0">
      <span ref={elapsed} className="w-8 text-right text-[10px] tabular-nums text-tertiary max-sm:hidden">
        0:00
      </span>
      <div
        className="relative flex h-2.5 flex-1 cursor-pointer touch-none items-center max-sm:h-1"
        data-scrubber
        data-dragging={dragging || undefined}
        {...handlers}
      >
        <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-hairline-strong transition-[height] duration-150 group-hover/scrub:h-[3px] max-sm:h-[2px]">
          <MixWindowHighlight />
          <div
            ref={bar}
            className="relative size-full origin-left scale-x-(--progress) rounded-full bg-primary [--progress:0]"
          />
        </div>
      </div>
      <span ref={remaining} className="w-8 text-left text-[10px] tabular-nums text-tertiary max-sm:hidden">
        0:00
      </span>
    </div>
  );
}

/**
 * The dock: what is playing on the left, transport and progress in the centre,
 * listening tools on the right. One quiet pane; the cover supplies the light.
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
      className="relative flex h-full w-full items-center overflow-hidden border-t border-hairline bg-panel px-4 shadow-dock max-sm:px-3"
      role="region"
      aria-label="Player"
    >
      {/* A whisper of the cover's own light at the leading edge. */}
      {tint && (
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 opacity-[0.1]"
          style={{ backgroundImage: `linear-gradient(90deg, ${tint}, transparent 85%)` }}
          aria-hidden="true"
        />
      )}

      <div className="relative z-1 grid h-full w-full min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,520px)_minmax(0,1fr)] items-center gap-3 max-lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)_auto] max-lg:gap-2 max-sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        {/* What is playing */}
        <div className="flex min-w-0 items-center gap-1">
          <Lcd />
          {hasTrack && (
            <div className="flex items-center gap-0.5 max-xl:hidden">
              <FavoriteButton videoId={videoId} className="ui-icon-btn size-7" size={15} />
              {track && <TrackMenu track={track} className="ui-icon-btn size-7" placement="above-start" />}
            </div>
          )}
        </div>

        {/* Transport and progress */}
        <div className="flex min-w-0 flex-col items-center justify-center gap-0.5">
          <div className="flex items-center justify-center gap-1 max-sm:gap-0.5">
            <button
              className={`${transportButton} max-sm:hidden aria-pressed:text-key`}
              aria-label="Shuffle"
              aria-pressed={shuffle}
              title="Shuffle"
              onClick={toggleShuffle}
            >
              <ShuffleIcon size={13} />
            </button>
            <button className={transportButton} disabled={!hasTrack} aria-label="Previous" title="Previous" onClick={previous}>
              <BackwardIcon size={15} />
            </button>
            <button
              className="grid size-8 place-items-center rounded-full bg-action text-action-ink shadow-[0_2px_10px_rgb(0_0_0/0.22)] transition-[transform,background-color] duration-150 hover:scale-[1.05] hover:bg-[var(--action-bg-hover)] active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
              disabled={!hasTrack}
              aria-label={playing ? 'Pause' : 'Play'}
              title={playing ? 'Pause' : 'Play'}
              onClick={togglePlay}
            >
              {playing ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
            </button>
            <button className={transportButton} disabled={!hasTrack || !hasNext} aria-label="Next" title="Next" onClick={next}>
              <ForwardIcon size={15} />
            </button>
            <button
              className={`${transportButton} max-sm:hidden aria-pressed:text-key`}
              aria-label={repeat === 'one' ? 'Repeat one' : repeat === 'all' ? 'Repeat all' : 'Repeat'}
              aria-pressed={repeat !== 'off'}
              title="Repeat"
              onClick={cycleRepeat}
            >
              {repeat === 'one' ? <RepeatOneIcon size={13} /> : <RepeatIcon size={13} />}
            </button>
          </div>
          <SeekBar />
        </div>

        {/* Listening tools */}
        <div className="flex min-w-0 items-center justify-end gap-0.5 text-secondary">
          <VolumeControl inline className="mr-0.5 max-lg:hidden" iconSize={15} />
          <span className="mx-0.5 hidden h-3.5 w-px bg-hairline xl:block" aria-hidden="true" />
          <button
            className="ui-icon-btn size-8 aria-pressed:text-key max-sm:hidden"
            aria-label="Lyrics"
            title="Lyrics"
            aria-pressed={sidePanel === 'lyrics'}
            onClick={() => toggleSidePanel('lyrics')}
          >
            {sidePanel === 'lyrics' ? <LyricsActiveIcon size={15} /> : <LyricsIcon size={15} />}
          </button>
          <button
            className="ui-icon-btn size-8 aria-pressed:text-key"
            aria-label="Up Next"
            title="Up Next"
            aria-pressed={sidePanel === 'up-next'}
            onClick={() => toggleSidePanel('up-next')}
          >
            <UpNextIcon size={15} />
          </button>
          <button
            className="ui-icon-btn size-8 max-lg:hidden"
            aria-label="Open full screen player"
            title="Full screen player"
            onClick={() => openFullScreen(true)}
          >
            <Maximize2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}
