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
  queries: vi.fn((target: { title: string; artist?: string }) =>
    [target.artist ? `${target.title} ${target.artist}` : target.title, target.title].filter(Boolean),
  ),
  createPlaylist: vi.fn(),
  addTracks: vi.fn(),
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
  SpotifyReadError: class SpotifyReadError extends Error {
    constructor(
      message: string,
      readonly partial: unknown[],
      readonly total: number,
    ) {
      super(message);
    }
  },
}));

vi.mock('@/data/match/trackMatcher', () => ({ best: mocks.best, queries: mocks.queries }));

vi.mock('@/playback/youtube/innertube', () => ({
  getSignedInnertube: async () => ({ music: { getPlaylist: mocks.getPlaylist } }),
}));

vi.mock('./api', () => ({
  createPlaylist: mocks.createPlaylist,
  addTracksToPlaylist: mocks.addTracks,
  fetchLibraryPlaylists: mocks.libraryPlaylists,
  fetchPlaylist: mocks.fetchPlaylist,
  searchSongs: mocks.searchSongs,
  PlaylistAddError: class PlaylistAddError extends Error {
    constructor(
      message: string,
      readonly added: number,
    ) {
      super(message);
    }
  },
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

import { SpotifyReadError } from '@/data/spotify/api';
import { importPlaylist } from './playlistImport';
import { PlaylistAddError } from './api';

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
  mocks.addTracks.mockImplementation(async (_id: string, ids: string[], report?: (done: number, total: number) => void) => {
    report?.(ids.length, ids.length);
    return ids.length;
  });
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
    // Made empty, then filled: a long list is refused if it arrives in one request.
    expect(mocks.createPlaylist).toHaveBeenCalledWith('Chill', [], 'Slow songs');
    expect(mocks.addTracks).toHaveBeenCalledWith('PLnew', ['yt-a', 'yt-c'], expect.any(Function));
    expect(result).toMatchObject({
      source: 'spotify',
      name: 'Chill',
      description: 'Slow songs',
      thumbnail: 'https://example.com/spotify.jpg',
      total: 3,
      matched: 2,
      duplicates: 0,
      unmatched: ['Missing — Artist'],
      unavailable: 0,
      partial: false,
      added: 2,
      playlistId: 'PLnew',
      duplicate: false,
      created: true,
    });
    expect(reports.some((r) => r.stage === 'matching')).toBe(true);
    expect(reports.at(-1)).toMatchObject({ stage: 'creating', done: 3, total: 3 });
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
    mocks.info.mockResolvedValue({
      name: 'Chill',
      description: 'Slow songs',
      owner: 'Someone',
      imageUrl: null,
      total: 0,
    });
    mocks.spotifyTracks.mockResolvedValue([]);
    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(mocks.createPlaylist).not.toHaveBeenCalled();
    expect(result).toMatchObject({ playlistId: null, created: false, duplicate: false, total: 0, matched: 0 });
  });

  it('counts Spotify entries the extension cannot return as unavailable', async () => {
    const source = [spotifyTrack('a', 'Keep A')];
    mocks.info.mockResolvedValue({
      name: 'Chill',
      description: null,
      owner: null,
      imageUrl: null,
      total: 3,
    });
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(source, 3);
      return source;
    });
    mocks.searchSongs.mockResolvedValue([ytTrack('yt-a', 'Keep A')]);

    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(result).toMatchObject({ total: 3, matched: 1, unmatched: [], unavailable: 2 });
    expect(mocks.createPlaylist).toHaveBeenCalledTimes(1);
  });

  it('reads a YouTube playlist in order, keeps its description and skips unavailable entries', async () => {
    const page = youtubePage({
      items: [{ track: ytTrack('yt-1', 'One') }, { track: null }, { track: ytTrack('yt-2', 'Two') }],
    });
    mocks.getPlaylist.mockResolvedValue(page);

    const result = await importPlaylist('youtube', YOUTUBE_URL, () => {});

    expect(mocks.getPlaylist).toHaveBeenCalledWith('VLPLBCF2DAC6FFB574DE');
    expect(mocks.createPlaylist).toHaveBeenCalledWith('Road Trip', [], 'Long drives');
    expect(mocks.addTracks).toHaveBeenCalledWith('PLnew', ['yt-1', 'yt-2'], expect.any(Function));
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

    expect(mocks.addTracks).toHaveBeenCalledWith('PLnew', ['yt-1', 'yt-3'], expect.any(Function));
    expect(result.total).toBe(2);
  });

  it('adds a song once when two source rows resolve to it', async () => {
    const source = [spotifyTrack('a', 'Song'), spotifyTrack('b', 'Song (Remastered)')];
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(source, 2);
      return source;
    });
    // The search answers with the same recording for both rows.
    mocks.searchSongs.mockResolvedValue([ytTrack('yt-same', 'Song')]);

    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(mocks.addTracks).toHaveBeenCalledWith('PLnew', ['yt-same'], expect.any(Function));
    expect(result).toMatchObject({ matched: 1, duplicates: 1, added: 1, total: 2 });
  });

  it('searches the title alone when the credited search finds nothing', async () => {
    const source = [spotifyTrack('a', 'Keep A')];
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(source, 1);
      return source;
    });
    // Spotify's credit lists an artist YouTube's title doesn't repeat.
    mocks.searchSongs.mockImplementation(async (query: string) =>
      query === 'Keep A' ? [ytTrack('yt-a', 'Keep A')] : [],
    );

    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(mocks.searchSongs).toHaveBeenCalledWith('Keep A Artist');
    expect(mocks.searchSongs).toHaveBeenCalledWith('Keep A');
    expect(result).toMatchObject({ matched: 1, added: 1 });
  });

  it('keeps the songs it read when Spotify stops part way', async () => {
    const read = [spotifyTrack('a', 'Keep A')];
    mocks.info.mockResolvedValue({
      name: 'Long',
      description: null,
      owner: null,
      imageUrl: null,
      total: 120,
    });
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(read, 120);
      throw new SpotifyReadError('Spotify fetchPlaylist failed (429)', read, 120);
    });
    mocks.searchSongs.mockResolvedValue([ytTrack('yt-a', 'Keep A')]);

    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(mocks.addTracks).toHaveBeenCalledWith('PLnew', ['yt-a'], expect.any(Function));
    expect(result).toMatchObject({
      partial: true,
      total: 120,
      matched: 1,
      added: 1,
      playlistId: 'PLnew',
      created: true,
    });
  });

  it('keeps the songs that landed when a batch is refused', async () => {
    const source = [spotifyTrack('a', 'Keep A'), spotifyTrack('b', 'Keep B')];
    mocks.info.mockResolvedValue({
      name: 'Long',
      description: null,
      owner: null,
      imageUrl: null,
      total: 2,
    });
    mocks.spotifyTracks.mockImplementation(async (_id: string, onPage: (all: unknown[], total: number) => void) => {
      onPage(source, 2);
      return source;
    });
    mocks.searchSongs.mockImplementation(async (query: string) => [ytTrack(query.startsWith('Keep A') ? 'yt-a' : 'yt-b', 'Song')]);
    mocks.addTracks.mockRejectedValue(new PlaylistAddError('YouTube Music refused the batch', 1));

    const result = await importPlaylist('spotify', SPOTIFY_URL, () => {});

    expect(result).toMatchObject({ playlistId: 'PLnew', created: true, matched: 2, added: 1 });
  });

  it('still reports progress while a YouTube playlist is read', async () => {
    const reports: ImportProgress[] = [];
    mocks.getPlaylist.mockResolvedValue(youtubePage({ items: [{ track: ytTrack('yt-1', 'One') }] }));

    await importPlaylist('youtube', YOUTUBE_URL, (progress) => reports.push(progress));

    expect(reports[0]).toMatchObject({ stage: 'reading', done: 0, total: 3 });
    expect(reports.some((r) => r.stage === 'reading' && r.done === 1)).toBe(true);
    expect(reports.at(-1)).toMatchObject({ stage: 'creating', done: 2 });
  });
});
