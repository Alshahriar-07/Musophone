import { ChevronDown, ListMusic, Music2, X } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import {
  BackwardIcon,
  ForwardIcon,
  PauseIcon,
  PlayIcon,
  RepeatIcon,
  RepeatOneIcon,
  ShuffleIcon,
} from '@/components/icons/Transport';
import { Artwork } from '@/components/music/Artwork';
import { formatDuration } from '@/components/music/links';
import { sizedArtwork } from '@/lib/artwork';
import { activeLyricIndex, artworkPixelsFor, layoutFor, syncedLyricLines, type FloatingLayout } from '@/floating/floatingPlayerModel';
import { closeFloatingPlayer } from '@/floating/controller';
import type { LyricLine } from '@/lyrics/model';
import { useLyrics } from '@/lyrics/useLyrics';
import { useLyricsSettings } from '@/lyrics/settings';
import { useArtworkPalette } from '@/shell/useArtworkTint';
import { getPlayhead, usePlayer } from '@/state/player';

const DEFAULT_LAYOUT = layoutFor(360, 300);

function useWidgetLayout(root: React.RefObject<HTMLDivElement | null>): FloatingLayout {
  const [layout, setLayout] = useState<FloatingLayout>(DEFAULT_LAYOUT);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = (width: number, height: number) => {
      setLayout((prev) => {
        const next = layoutFor(width, height);
        if (
          prev.size === next.size &&
          prev.shape === next.shape &&
          prev.tight === next.tight &&
          prev.art === next.art
        ) {
          return prev;
        }
        return next;
      });
    };
    measure(el.clientWidth, el.clientHeight);
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) measure(rect.width, rect.height);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [root]);

  return layout;
}

/**
 * Follow the shared playhead and re-render only when the active lyric line
 * changes. Reads the opener's audio element through getPlayhead(), and uses
 * the PiP window's own animation frame loop while that window is open.
 */
function useActiveLyricIndex(lines: LyricLine[], frameWindow: Window | null): number {
  const [index, setIndex] = useState(-1);
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => {
    if (lines.length === 0) {
      setIndex(-1);
      return;
    }
    const win = frameWindow ?? window;
    let raf = 0;
    let last = -2;

    const update = () => {
      const head = getPlayhead();
      const next = activeLyricIndex(linesRef.current, head ? head.sec * 1000 : 0);
      if (next !== last) {
        last = next;
        setIndex(next);
      }
    };

    update();
    const loop = () => {
      update();
      raf = win.requestAnimationFrame(loop);
    };
    raf = win.requestAnimationFrame(loop);
    return () => {
      try {
        win.cancelAnimationFrame(raf);
      } catch {
        // The PiP window may already be closed when this cleans up.
      }
    };
  }, [frameWindow, lines]);

  return index;
}

function lineText(line: LyricLine, latinScript: boolean): string {
  const text = latinScript && line.romanizedText ? line.romanizedText : line.text;
  return text.replace(/\s+/g, ' ').trim();
}

function artistNames(artists: { name: string }[]): string {
  return artists.map((artist) => artist.name).filter(Boolean).join(', ');
}

/**
 * The floating music widget. It is rendered through a portal into the
 * Document Picture-in-Picture window when available, or into a resizable
 * fixed panel in the page as the fallback. All state comes from the existing
 * player and lyrics stores — there is no second audio engine.
 */
export function FloatingPlayerWidget({
  variant,
  portalDocument,
}: {
  variant: 'pip' | 'inline';
  portalDocument?: Document | null;
}) {
  const root = useRef<HTMLDivElement>(null);
  const layout = useWidgetLayout(root);
  const [queueOpen, setQueueOpen] = useState(false);

  const nowPlaying = usePlayer((s) => s.nowPlaying);
  const status = usePlayer((s) => s.status);
  const queue = usePlayer((s) => s.queue);
  const index = usePlayer((s) => s.index);
  const shuffle = usePlayer((s) => s.shuffle);
  const repeat = usePlayer((s) => s.repeat);
  const hasNext = usePlayer((s) => s.index + 1 < s.queue.length || s.repeat !== 'off' || (s.autoplay && s.index >= 0));
  const track = usePlayer((s) => {
    const entry = s.queue[s.index]?.track;
    return entry && entry.videoId === s.nowPlaying?.videoId ? entry : null;
  });
  const { togglePlay, next, previous, toggleShuffle, cycleRepeat, jumpTo } = usePlayer.getState();

  const playing = status === 'playing' || status === 'buffering';
  const hasTrack = nowPlaying !== null;
  const frameWindow = variant === 'pip' ? (portalDocument?.defaultView ?? null) : null;

  const upcoming = useMemo(() => (index >= 0 ? queue.slice(index + 1) : []), [queue, index]);

  const lyrics = useLyrics();
  const latinScript = useLyricsSettings((s) => s.latinScript);
  const result = lyrics.data;
  const lyricLines = useMemo(() => syncedLyricLines(result), [result]);
  const lyricIndex = useActiveLyricIndex(lyricLines, frameWindow);

  const palette = useArtworkPalette(nowPlaying?.artworkUrl ?? null);
  const ambientUrl = nowPlaying?.artworkUrl ? sizedArtwork(nowPlaying.artworkUrl, 60) : null;
  const artPixels = artworkPixelsFor(layout);

  useEffect(() => {
    if (!hasTrack) setQueueOpen(false);
  }, [hasTrack]);

  const title = nowPlaying?.title ?? 'Nothing playing';
  const artist = nowPlaying?.artist ?? (hasTrack ? '' : 'Choose a song to start listening');
  const albumName = track?.album?.name ?? null;
  const statusText = !hasTrack ? 'Ready' : playing ? 'Playing' : status === 'error' ? 'Playback error' : 'Paused';

  const repeatLabel = repeat === 'one' ? 'Repeat one' : repeat === 'all' ? 'Repeat all' : 'Repeat';

  let lyricContent: ReactNode;
  if (!nowPlaying) {
    lyricContent = <p className="mpw-lyric-fallback">Your music keeps playing when this window closes.</p>;
  } else if (lyricLines.length === 0) {
    if (lyrics.isPending || (lyrics.isFetching && !result)) {
      lyricContent = <p className="mpw-lyric-fallback">Finding live lyrics…</p>;
    } else if (result?.synced) {
      lyricContent = <p className="mpw-lyric-fallback">Instrumental · no live lyrics</p>;
    } else if (result && !result.synced) {
      lyricContent = <p className="mpw-lyric-fallback">Lyrics aren’t timed for this song</p>;
    } else {
      lyricContent = <p className="mpw-lyric-fallback">No live lyrics for this song</p>;
    }
  } else if (lyricIndex < 0) {
    lyricContent = (
      <p className="mpw-lyric-fallback">{`♪ ${artist || albumName || title}`}</p>
    );
  } else {
    const current = lyricLines[lyricIndex]!;
    const previous = lyricIndex > 0 ? lyricLines[lyricIndex - 1] : null;
    const nextLine = lyricIndex + 1 < lyricLines.length ? lyricLines[lyricIndex + 1] : null;
    lyricContent = (
      <>
        {previous && (
          <p key={`prev-${lyricIndex}`} className="mpw-lyric-prev">
            {lineText(previous, latinScript)}
          </p>
        )}
        <p key={`line-${lyricIndex}`} className="mpw-lyric-current">
          {lineText(current, latinScript)}
        </p>
        {nextLine && (
          <p key={`next-${lyricIndex}`} className="mpw-lyric-next">
            {lineText(nextLine, latinScript)}
          </p>
        )}
      </>
    );
  }

  const style = {
    '--mpw-art': `${layout.art}px`,
    '--mpw-glow': palette?.glow ?? 'transparent',
    '--mpw-tint': palette?.tint ?? 'transparent',
  } as CSSProperties;

  return (
    <div
      ref={root}
      className="mpw"
      data-size={layout.size}
      data-shape={layout.shape}
      data-tight={layout.tight || undefined}
      data-playing={playing ? 'true' : 'false'}
      data-queue={queueOpen || undefined}
      style={style}
      role="region"
      aria-label="MusoPhone floating player"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && queueOpen) {
          event.stopPropagation();
          setQueueOpen(false);
        }
      }}
    >
      <div className="mpw-ambient" aria-hidden="true">
        {ambientUrl && (
          <img
            key={ambientUrl}
            src={ambientUrl}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
          />
        )}
      </div>

      <div className="mpw-frame">
        <header className="mpw-topbar">
          <span className="mpw-status">
            <span className="mpw-status-dot" aria-hidden="true" />
            <span>{statusText}</span>
          </span>
          <button
            type="button"
            className="mpw-iconbtn"
            aria-label="Close floating player"
            title="Close (music keeps playing)"
            onClick={() => closeFloatingPlayer()}
          >
            <X aria-hidden="true" />
          </button>
        </header>

        <div className="mpw-body" aria-hidden={queueOpen || undefined}>
          <div className="mpw-track">
            <div className="mpw-art">
              {ambientUrl && (
                <img
                  className="mpw-art-bg"
                  src={ambientUrl}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  draggable={false}
                />
              )}
              {nowPlaying?.artworkUrl ? (
                <Artwork
                  src={nowPlaying.artworkUrl}
                  displayWidth={artPixels}
                  radius="0px"
                  eager
                  className="mpw-art-img"
                />
              ) : (
                <span className="mpw-art-empty" aria-hidden="true">
                  <Music2 />
                </span>
              )}
            </div>

            <div className="mpw-meta">
              <p className="mpw-title" title={title}>
                {title}
              </p>
              {artist && (
                <span className="mpw-artist" title={artist}>
                  {artist}
                </span>
              )}
              {albumName && (
                <span className="mpw-album" title={albumName}>
                  {albumName}
                </span>
              )}
            </div>

            <button
              type="button"
              className="mpw-iconbtn mpw-queue-btn"
              aria-label={upcoming.length > 0 ? `Up next, ${upcoming.length} songs` : 'Up next'}
              aria-pressed={queueOpen}
              title="Up next"
              onClick={() => setQueueOpen((open) => !open)}
            >
              <ListMusic aria-hidden="true" />
              {upcoming.length > 0 && (
                <span className="mpw-count" aria-hidden="true">
                  {upcoming.length > 99 ? '99+' : upcoming.length}
                </span>
              )}
            </button>
          </div>

          <div className="mpw-controls" role="group" aria-label="Playback controls">
            <button
              type="button"
              className="mpw-ctrl"
              aria-label="Shuffle"
              aria-pressed={shuffle}
              title="Shuffle"
              onClick={toggleShuffle}
            >
              <ShuffleIcon aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mpw-ctrl"
              disabled={!hasTrack}
              aria-label="Previous"
              title="Previous"
              onClick={previous}
            >
              <BackwardIcon aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mpw-ctrl mpw-ctrl--play"
              disabled={!hasTrack}
              aria-label={playing ? 'Pause' : 'Play'}
              title={playing ? 'Pause' : 'Play'}
              onClick={togglePlay}
            >
              {playing ? <PauseIcon aria-hidden="true" /> : <PlayIcon aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="mpw-ctrl"
              disabled={!hasTrack || !hasNext}
              aria-label="Next"
              title="Next"
              onClick={next}
            >
              <ForwardIcon aria-hidden="true" />
            </button>
            <button
              type="button"
              className="mpw-ctrl"
              aria-label={repeatLabel}
              aria-pressed={repeat !== 'off'}
              title={repeatLabel}
              onClick={cycleRepeat}
            >
              {repeat === 'one' ? <RepeatOneIcon aria-hidden="true" /> : <RepeatIcon aria-hidden="true" />}
            </button>
          </div>

          <div className="mpw-lyrics" aria-live="polite" aria-atomic="true">
            {lyricContent}
          </div>
        </div>

        <div className="mpw-queue" hidden={!queueOpen} role="region" aria-label="Up Next">
          <div className="mpw-queue-head">
            <div className="mpw-queue-heading">
              <h2 className="mpw-queue-title">Up Next</h2>
              {upcoming.length > 0 && (
                <span className="mpw-queue-sub">
                  {upcoming.length} {upcoming.length === 1 ? 'song' : 'songs'}
                </span>
              )}
            </div>
            <button
              type="button"
              className="mpw-iconbtn"
              aria-label="Close queue"
              title="Back to player"
              onClick={() => setQueueOpen(false)}
            >
              <ChevronDown aria-hidden="true" />
            </button>
          </div>

          {upcoming.length === 0 ? (
            <div className="mpw-queue-empty">
              <p className="mpw-queue-empty-title">Nothing queued next</p>
              <p className="mpw-queue-empty-detail">
                Add songs from any track’s menu, or let AutoPlay pick what comes after this song.
              </p>
            </div>
          ) : (
            <ul className="mpw-queue-list">
              {upcoming.map((entry, offset) => {
                const item = entry.track;
                const credit = artistNames(item.artists) || 'Unknown Artist';
                const thumb = item.thumbnail ? sizedArtwork(item.thumbnail, 40) : null;
                return (
                  <li key={entry.entryId}>
                    <button
                      type="button"
                      className="mpw-queue-row"
                      onClick={() => {
                        jumpTo(index + 1 + offset);
                        setQueueOpen(false);
                      }}
                    >
                      <span className="mpw-queue-art">
                        {thumb && (
                          <img
                            src={thumb}
                            alt=""
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            draggable={false}
                          />
                        )}
                      </span>
                      <span className="mpw-queue-info">
                        <span className="mpw-queue-name">{item.title}</span>
                        <span className="mpw-queue-artist">{credit}</span>
                      </span>
                      <span className="mpw-queue-dur">{formatDuration(item.durationSec)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
