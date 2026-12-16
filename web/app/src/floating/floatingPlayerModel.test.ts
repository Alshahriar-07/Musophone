import { describe, expect, it } from 'vitest';
import type { LyricLine } from '@/lyrics/model';
import { activeLyricIndex, artworkPixelsFor, layoutFor, syncedLyricLines } from './floatingPlayerModel';

const line = (timeMs: number, text: string): LyricLine => ({
  timeMs,
  text,
  words: [],
  sungUntilMs: null,
  background: null,
  alignment: 'start',
});

describe('floating player layout', () => {
  it('starts in standard mode at the default desktop size', () => {
    expect(layoutFor(360, 300)).toMatchObject({ size: 'standard', shape: 'vertical', tight: false });
  });

  it('switches to compact for narrow or short windows and tight for very short ones', () => {
    expect(layoutFor(280, 300)).toMatchObject({ size: 'compact', tight: false });
    expect(layoutFor(380, 220)).toMatchObject({ size: 'compact', shape: 'wide' });
    expect(layoutFor(360, 180)).toMatchObject({ size: 'compact', tight: true });
  });

  it('uses a wide two-column shape for wider windows and expands large ones', () => {
    expect(layoutFor(520, 300)).toMatchObject({ size: 'standard', shape: 'wide' });
    expect(layoutFor(700, 340)).toMatchObject({ size: 'expanded', shape: 'wide' });
    expect(layoutFor(420, 520)).toMatchObject({ size: 'expanded', shape: 'vertical' });
  });

  it('keeps artwork requests modest in every mode', () => {
    expect(artworkPixelsFor(layoutFor(280, 300))).toBe(56);
    expect(artworkPixelsFor(layoutFor(360, 300))).toBe(88);
    expect(artworkPixelsFor(layoutFor(700, 340))).toBe(116);
    expect(artworkPixelsFor(layoutFor(420, 520))).toBe(176);
    expect(artworkPixelsFor(layoutFor(360, 180))).toBe(40);
  });
});

describe('live lyric selection', () => {
  const lines = [line(1000, 'one'), line(3000, 'two'), line(6000, 'three')];

  it('returns the last line at or before the playhead', () => {
    expect(activeLyricIndex(lines, 0)).toBe(-1);
    expect(activeLyricIndex(lines, 1000)).toBe(0);
    expect(activeLyricIndex(lines, 4500)).toBe(1);
    expect(activeLyricIndex(lines, 9000)).toBe(2);
  });

  it('never uses unsynced lyrics or empty timed lines', () => {
    const result = { synced: false, lines };
    expect(syncedLyricLines(result)).toEqual([]);
    const synced = { synced: true, lines: [line(0, '  '), line(500, 'hello'), line(1000, 'world')] };
    expect(syncedLyricLines(synced).map((l) => l.text)).toEqual(['hello', 'world']);
  });
});
