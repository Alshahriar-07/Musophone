import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ImportProgress } from './playlistImport';

/**
 * The one-click import's control flow, without a browser: the source readers
 * are replaced at their edges (extension calls, YouTube.js, search), while the
 * importer's own decisions about order, duplicates and unmatched tracks run.
 */

const mocks = vi.hoisted(() => ({
  info: vi.fn(),
  spotifyTracks: vi.fn(),
  searchSongs: vi.fn(),
  best: vi.fn((candidates: { track: unknown }[]) => candidates[0] ?? null),
  createPlaylist: vi.fn(),
  libraryPlaylists: vi.fn(),
  fetchPlaylist: vi.fn(),
  getPlaylist: vi.fn(),
}));

vi.mock('@/data/spotify/api', () => ({
  candidateOf: (track: {
    title: string;
    artists: { name: string }[];
    durationSec: number | null;
    album: { name: string } | null;
    explicit: boolean;
  }) => ({
    title: track.title,
    artist: track.artists.map((a) => a.name).join(', '),
    durationSec: track.durationSec,
    album: track.album?.name ?? null,
    explicit: track.explicit,
  }),
  fetchSpotifyPlaylistInfo: mocks.info,
  fetchSpotifyTracks: mocks.spotifyTracks,
}));

vi.mock('@/data/match/trackMatcher', () => ({ best: mocks.best }));

vi.mock('@/playback/youtube/innertube', () => ({
  getSignedInnertube: async () => ({ music: { getPlaylist: mocks.getPlaylist } }),
}));

vi.mock('./api', () => ({
  createPlaylist: mocks.createPlaylist,
  fetchLibraryPlaylists: mocks.libraryPlaylists,
  fetchPlaylist: mocks.fetchPlaylist,
  searchSongs: mocks.searchSongs,
}));

vi.mock('./mappers', () => ({
  mapPlaylist: (id: string, page: { title: string; description?: string; meta?: string; thumbnail?: string }) => ({
    id,
    title: page.title,
    description: page.description ?? null,
    meta: page.meta ?? '',
    thumbnail: page.thumbnail ?? null,
  }),
  mapTrack: (item: { track: unknown } | null) => item?.track ?? null,
}));

import { importPlaylist } from './playlistImport';

const SPOTIFY_ID = '37i9dQZF1DXcBWIGoYBM5M';
const SPOTIFY_URL = `https://open.spotify.com/playlist/${SPOTIFY_ID}`;
const YOUTUBE_URL = 'https://www.youtube.com/playlist?list=PLBCF2DAC6FFB574DE';

function spotifyTrack(id: string, title: string) {
  return {
    id,
    title,
    artist: 'Artist',
    album: 'Album',
    durationMs: 200_000,
    imageUrl: null,
  };
}

function ytTrack(videoId: string, title: string) {
  return {
    videoId,
    title,
    artists: [{ name: 'Artist', id: null }],
    album: null,
    durationSec: 200,
    explicit: false,
    thumbnail: null,
    index: null,
    plays: null,
  };
}

function youtubePage(overrides: Record<string, unknown> = {}) {
  return {
    title: 'Road Trip',
    description: 'Long drives',
    meta: '3 songs',
    thumbnail: 'https://example.com/cover.jpg',
    items: [],
    has_continuation: false,
    getContinuation: vi.fn(),
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.best.mockImplementation((candidates: { track: unknown }[]) => candidates[0] ?? null);
  mocks.createPlaylist.mockResolvedValue('PLnew');
  mocks.libraryPlaylists.mockResolvedValue([]);
  mocks.fetchPlaylist.mockResolvedValue({ page: { tracks: [] }, more: null });
  mocks.info.mockResolvedValue({
    name: 'Chill',
    description: 'Slow songs',
    owner: 'Someone',
    imageUrl: 'https://example.com/spotify.jpg',
    total: 3,
  });
});

describe('importPlaylist', () => {
  it('rejects a link that is not a playlist URL without reading anything', async () => {
    await expect(importPlaylist('spotify', 'https://open.spotify.com/album/x', () => {})).rejects.toThrow(
      'not a valid Spotify playlist link',
    );
    expect(mocks.info).not.toHaveBeenCalled();
    expect(mocks.createPlaylist).not.toHaveBeenCalled();
  });

  it('imports matched Spotify tracks in source order and reports the rest', async () => {
    const source = [spotifyTrack('a', 'Keep A'), spotifyTrack('b', 'Missing'), spotifyTrack('c', 'Keep C')];
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(source, source.length);
      return source;
    });
    mocks.searchSongs.mockImplementation(async (query: string) =>
      query.startsWith('Missing') ? [] : [ytTrack(query.startsWith('Keep A') ? 'yt-a' : 'yt-c', 'Keep')],
    );

    const reports: ImportProgress[] = [];
    const result = await importPlaylist('spotify', SPOTIFY_URL, (progress) => reports.push(progress));

    expect(mocks.createPlaylist).toHaveBeenCalledTimes(1);
    expect(mocks.createPlaylist).toHaveBeenCalledWith('Chill', ['yt-a', 'yt-c'], 'Slow songs');
    expect(result).toMatchObject({
      source: 'spotify',
      name: 'Chill',
      description: 'Slow songs',
      thumbnail: 'https://example.com/spotify.jpg',
      total: 3,
      matched: 2,
      unmatched: ['Missing — Artist'],
      unavailable: 0,
      playlistId: 'PLnew',
      duplicate: false,
      created: true,
    });
    expect(reports.some((r) => r.stage === 'matching')).toBe(true);
    expect(reports.at(-1)).toMatchObject({ stage: 'creating', done: 1, total: 1 });
  });

  it('does not create a second playlist when one with the same name exists', async () => {
    const source = [spotifyTrack('a', 'Keep A')];
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(source, source.length);
      return source;
    });
    mocks.searchSongs.mockResolvedValue([ytTrack('yt-a', 'Keep A')]);
    mocks.libraryPlaylists.mockResolvedValue([{ id: 'VLPLold', kind: 'playlist', title: '  chill ' }]);
    mocks.fetchPlaylist.mockResolvedValue({ page: { tracks: [ytTrack('yt-a', 'Keep A')] }, more: null });

    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(mocks.fetchPlaylist).toHaveBeenCalledWith('VLPLold');
    expect(mocks.createPlaylist).not.toHaveBeenCalled();
    expect(result).toMatchObject({ playlistId: 'PLold', duplicate: true, created: false, matched: 1 });
  });

  it('imports anyway when a same-name playlist holds different tracks', async () => {
    const source = [spotifyTrack('a', 'Keep A')];
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(source, source.length);
      return source;
    });
    mocks.searchSongs.mockResolvedValue([ytTrack('yt-a', 'Keep A')]);
    mocks.libraryPlaylists.mockResolvedValue([{ id: 'VLPLold', kind: 'playlist', title: 'Chill' }]);
    mocks.fetchPlaylist.mockResolvedValue({ page: { tracks: [ytTrack('someone-else', 'Other')] }, more: null });

    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(mocks.createPlaylist).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ playlistId: 'PLnew', duplicate: false, created: true });
  });

  it('creates nothing when the source has no playable tracks', async () => {
    mocks.spotifyTracks.mockResolvedValue([]);
    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(mocks.createPlaylist).not.toHaveBeenCalled();
    expect(result).toMatchObject({ playlistId: null, created: false, duplicate: false, total: 0, matched: 0 });
  });

  it('reads a YouTube playlist in order, keeps its description and skips unavailable entries', async () => {
    const page = youtubePage({
      items: [{ track: ytTrack('yt-1', 'One') }, { track: null }, { track: ytTrack('yt-2', 'Two') }],
    });
    mocks.getPlaylist.mockResolvedValue(page);

    const result = await importPlaylist('youtube', YOUTUBE_URL, () => {});

    expect(mocks.getPlaylist).toHaveBeenCalledWith('VLPLBCF2DAC6FFB574DE');
    expect(mocks.createPlaylist).toHaveBeenCalledWith('Road Trip', ['yt-1', 'yt-2'], 'Long drives');
    expect(result).toMatchObject({
      source: 'youtube',
      name: 'Road Trip',
      total: 3,
      matched: 2,
      unavailable: 1,
      unmatched: ['Unavailable video'],
      playlistId: 'PLnew',
    });
  });

  it('reads every continuation page before creating the playlist', async () => {
    const continuation = youtubePage({
      title: '',
      description: null,
      meta: '',
      thumbnail: null,
      items: [{ track: ytTrack('yt-3', 'Three') }],
      has_continuation: false,
    });
    mocks.getPlaylist.mockResolvedValue(
      youtubePage({
        items: [{ track: ytTrack('yt-1', 'One') }],
        has_continuation: true,
        getContinuation: vi.fn().mockResolvedValue(continuation),
      }),
    );

    const result = await importPlaylist('youtube', YOUTUBE_URL, () => {});

    expect(mocks.createPlaylist).toHaveBeenCalledWith('Road Trip', ['yt-1', 'yt-3'], 'Long drives');
    expect(result.total).toBe(2);
  });

  it('still reports progress while a YouTube playlist is read', async () => {
    const reports: ImportProgress[] = [];
    mocks.getPlaylist.mockResolvedValue(youtubePage({ items: [{ track: ytTrack('yt-1', 'One') }] }));

    await importPlaylist('youtube', YOUTUBE_URL, (progress) => reports.push(progress));

    expect(reports[0]).toMatchObject({ stage: 'reading', done: 0, total: 3 });
    expect(reports.some((r) => r.stage === 'reading' && r.done === 1)).toBe(true);
    expect(reports.at(-1)).toMatchObject({ stage: 'creating', done: 1 });
  });
});
