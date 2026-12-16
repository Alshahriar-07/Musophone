import type { LyricLine } from '@/lyrics/model';

export type FloatingSize = 'compact' | 'standard' | 'expanded';
export type FloatingShape = 'vertical' | 'wide';

export interface FloatingLayout {
  size: FloatingSize;
  shape: FloatingShape;
  /** Very short or very narrow windows drop secondary text and tighten gaps. */
  tight: boolean;
  width: number;
  height: number;
  /** Artwork slot in CSS pixels, sized for the window's height. */
  art: number;
}

export const DEFAULT_FLOATING_SIZE = { width: 360, height: 300 } as const;

const clamp = (min: number, value: number, max: number) => Math.min(max, Math.max(min, Math.round(value)));

function artFor(size: FloatingSize, shape: FloatingShape, tight: boolean, height: number): number {
  if (tight) return 40;
  if (size === 'compact') return shape === 'wide' ? 52 : 56;
  if (size === 'standard') return shape === 'wide' ? 80 : 88;
  // Expanded: the cover grows with the window height, within bounds, so a tall
  // widget does not leave the track row stranded above a large empty middle.
  return shape === 'wide' ? clamp(96, height * 0.34, 140) : clamp(128, height * 0.36, 176);
}

/**
 * Pick a layout from the window's own content box. This is a reflow decision,
 * not a scale factor: CSS changes artwork size, metadata and lyric lines per
 * mode, and moves the lyric column beside the controls for wide windows.
 */
export function layoutFor(rawWidth: number, rawHeight: number): FloatingLayout {
  const width = Number.isFinite(rawWidth) && rawWidth > 0 ? rawWidth : DEFAULT_FLOATING_SIZE.width;
  const height = Number.isFinite(rawHeight) && rawHeight > 0 ? rawHeight : DEFAULT_FLOATING_SIZE.height;
  const shape: FloatingShape = width >= 360 && width / Math.max(height, 1) >= 1.45 ? 'wide' : 'vertical';
  const tight = height < 190 || width < 250;

  let size: FloatingSize;
  if (width < 320 || height < 225) {
    size = 'compact';
  } else if (
    (width >= 460 && height >= 320) ||
    (width >= 340 && height >= 440) ||
    (width >= 560 && height >= 250)
  ) {
    size = 'expanded';
  } else {
    size = 'standard';
  }

  return { size, shape, tight, width, height, art: artFor(size, shape, tight, height) };
}

/** CSS pixel size of the artwork slot, used to request an appropriate image. */
export function artworkPixelsFor(layout: FloatingLayout): number {
  return layout.art;
}

/** Non-empty, timed lines only. Untimed lines never enter the live lyric line. */
export function syncedLyricLines(result: { synced: boolean; lines: LyricLine[] } | null | undefined): LyricLine[] {
  if (!result?.synced) return [];
  return result.lines.filter((line) => line.text.trim().length > 0 && Number.isFinite(line.timeMs));
}

/**
 * Index of the last lyric line that starts at or before [ms], or -1 before
 * the first line. [lines] is in playback time order.
 */
export function activeLyricIndex(lines: readonly Pick<LyricLine, 'timeMs'>[], ms: number): number {
  let low = 0;
  let high = lines.length - 1;
  let found = -1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid]!.timeMs <= ms) {
      found = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return found;
}
