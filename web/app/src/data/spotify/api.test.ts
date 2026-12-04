import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SpotifyTrack } from '@musophone/shared/bridge';
import { fetchSpotifyTracks, SpotifyReadError } from './api';

/**
 * Spotify pagination, without Spotify: the bridge's `spotify.tracks` is
 * replaced with pages, while the reader's own decisions about where the next
 * page starts and when the list has ended are the ones under test.
 */

const mocks = vi.hoisted(() => ({ call: vi.fn() }));

vi.mock('@/extension/bridge', () => ({
  getBridge: () => ({ call: mocks.call }),
}));

function track(id: string): SpotifyTrack {
  return { id, title: id, artist: 'Artist', album: 'Album', durationMs: 200_000, imageUrl: null };
}

/** Pages keyed by the offset they answer, each with its entries and its total. */
function pages(map: Record<number, { items: SpotifyTrack[]; raw: number; total: number }>) {
  mocks.call.mockImplementation(async (method: string, params: { offset: number }) => {
    expect(method).toBe('spotify.tracks');
    const page = map[params.offset];
    if (!page) return { items: [], raw: 0, total: 0 };
    return page;
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('fetchSpotifyTracks', () => {
  it('starts each page after the entries it returned, not after the songs it parsed', async () => {
    // A page holding an episode returns three entries but two songs.
    pages({
      0: { items: [track('a'), track('b')], raw: 3, total: 5 },
      3: { items: [track('c'), track('d')], raw: 2, total: 5 },
    });

    const read = await fetchSpotifyTracks('list', () => {});

    expect(read.map((t) => t.id)).toEqual(['a', 'b', 'c', 'd']);
    expect(mocks.call.mock.calls.map(([, params]) => (params as { offset: number }).offset)).toEqual([0, 3]);
  });

  it('reads a playlist of several hundred songs to its end', async () => {
    const full = Array.from({ length: 100 }, (_, i) => track(`a${i}`));
    const half = Array.from({ length: 50 }, (_, i) => track(`b${i}`));
    pages({
      0: { items: full, raw: 100, total: 250 },
      100: { items: full, raw: 100, total: 250 },
      200: { items: half, raw: 50, total: 250 },
    });

    const read = await fetchSpotifyTracks('list', () => {});

    expect(read).toHaveLength(250);
    expect(mocks.call).toHaveBeenCalledTimes(3);
  });

  it('does not stop after one page when the reported total is too small', async () => {
    const full = Array.from({ length: 100 }, (_, i) => track(`a${i}`));
    pages({
      0: { items: full, raw: 100, total: 100 },
      100: { items: [track('b')], raw: 1, total: 100 },
    });

    const read = await fetchSpotifyTracks('list', () => {});

    expect(read).toHaveLength(101);
  });

  it('ends when a page returns nothing, even if the total says otherwise', async () => {
    pages({
      0: { items: [track('a'), track('b')], raw: 2, total: 10 },
      2: { items: [], raw: 0, total: 10 },
    });

    const read = await fetchSpotifyTracks('list', () => {});

    expect(read.map((t) => t.id)).toEqual(['a', 'b']);
    expect(mocks.call).toHaveBeenCalledTimes(2);
  });

  it('keeps what it read when a later page fails', async () => {
    mocks.call
      .mockResolvedValueOnce({ items: [track('a')], raw: 100, total: 200 })
      .mockRejectedValueOnce(new Error('Spotify fetchPlaylist failed (429)'));

    const error = await fetchSpotifyTracks('list', () => {}).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(SpotifyReadError);
    expect((error as SpotifyReadError).partial.map((t) => t.id)).toEqual(['a']);
    expect((error as SpotifyReadError).total).toBe(200);
  });
});
