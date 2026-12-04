import type { SpotifyTrack } from '@musophone/shared/bridge';
import type { YTMusic } from 'youtubei.js/web';
import { best, queries } from '@/data/match/trackMatcher';
import {
  candidateOf,
  fetchSpotifyPlaylistInfo,
  fetchSpotifyTracks,
  SpotifyReadError,
} from '@/data/spotify/api';
import { getSignedInnertube } from '@/playback/youtube/innertube';
import { addTracksToPlaylist, createPlaylist, fetchLibraryPlaylists, fetchPlaylist, searchSongs, PlaylistAddError } from './api';
import { mapPlaylist, mapTrack } from './mappers';
import {
  parseSpotifyPlaylistUrl,
  parseYouTubePlaylistUrl,
  playlistTitleKey,
  type PlaylistSource,
} from './playlistLinks';
import type { Track } from './types';

/**
 * The one-click import behind the playlist page's "Add playlist".
 *
 * A link is read through the same path as the rest of the app: Spotify through
 * the browser extension, YouTube through YouTube.js. Spotify rows are matched
 * against YouTube Music with the strict matcher (a candidate is only accepted
 * when its title, artist, runtime and version agree), so a track with no real
 * match is reported, never silently replaced by an unrelated song. The result
 * is then created as a private YouTube Music playlist on the signed-in account,
 * which is the app's library and the only durable playlist store it has.
 */

export type ImportStage = 'reading' | 'matching' | 'creating';

export interface ImportProgress {
  stage: ImportStage;
  /** Items handled in this stage. */
  done: number;
  /** Items expected, or 0 while the source has not said. */
  total: number;
  text: string;
}

export interface ImportResult {
  source: PlaylistSource;
  name: string;
  description: string | null;
  thumbnail: string | null;
  /** Source tracks considered (matched + unmatched). */
  total: number;
  /** Distinct matched songs: the playlist's length. */
  matched: number;
  /** Matched rows dropped because the same song was already in the list. */
  duplicates: number;
  /** Labels of tracks with no acceptable YouTube Music match. */
  unmatched: string[];
  /** The subset of [unmatched] that the source itself says is unavailable. */
  unavailable: number;
  /** True when the source could not be read to its end; what was read was kept. */
  partial: boolean;
  /** How many songs actually landed in the playlist. */
  added: number;
  playlistId: string | null;
  duplicate: boolean;
  created: boolean;
}

interface SourcePlaylist {
  name: string;
  description: string | null;
  thumbnail: string | null;
  total: number;
  tracks: Track[];
  duplicates: number;
  unmatched: string[];
  unavailable: number;
  partial: boolean;
}

type Report = (progress: ImportProgress) => void;

/** How many Spotify rows are matched at once (MainViewModel.SPOTIFY_MATCH_PARALLELISM). */
const MATCH_PARALLELISM = 6;

/** A playlist entry YouTube itself marks as gone. */
const UNAVAILABLE_TITLE =
  /^(?:\[?(?:deleted|private) video\]?|video unavailable|this video is unavailable|unavailable)$/i;

/**
 * Reads [url] and creates the playlist it names. Returns what was read and
 * what was made; an empty source or an existing same-name playlist creates
 * nothing and says so instead of failing.
 */
export async function importPlaylist(
  source: PlaylistSource,
  url: string,
  report: Report,
): Promise<ImportResult> {
  const id =
    source === 'spotify' ? parseSpotifyPlaylistUrl(url) : parseYouTubePlaylistUrl(url);
  if (!id) {
    throw new Error(
      source === 'spotify'
        ? 'That is not a valid Spotify playlist link.'
        : 'That is not a valid YouTube playlist link.',
    );
  }

  const list =
    source === 'spotify' ? await readSpotify(id, report) : await readYouTube(id, report);
  const base = {
    source,
    name: list.name,
    description: list.description,
    thumbnail: list.thumbnail,
    total: list.total,
    matched: list.tracks.length,
    duplicates: list.duplicates,
    unmatched: list.unmatched,
    unavailable: list.unavailable,
    partial: list.partial,
  };

  // Nothing playable: make no empty shelf, and say why.
  if (!list.tracks.length) {
    return { ...base, added: 0, playlistId: null, duplicate: false, created: false };
  }

  // A second import of the same list should reopen the first one, not stack
  // identical playlists in the library.
  const existing = await findExisting(
    list.name,
    list.tracks.map((track) => track.videoId),
  );
  if (existing) {
    return { ...base, added: 0, playlistId: existing, duplicate: true, created: false };
  }

  const videoIds = list.tracks.map((track) => track.videoId);
  const description =
    list.description ??
    (source === 'spotify' ? 'Imported from Spotify with MusoPhone' : 'Imported from YouTube with MusoPhone');

  // The playlist is made empty, then filled a batch at a time: a request
  // carrying a thousand ids is refused, and one refused batch would leave a
  // long playlist stuck at nothing. Every batch that lands stays, so a
  // failure part way keeps the songs already added.
  report({ stage: 'creating', done: 0, total: videoIds.length + 1, text: 'Creating playlist...' });
  const playlistId = await createPlaylist(list.name, [], description);
  report({ stage: 'creating', done: 1, total: videoIds.length + 1, text: 'Adding tracks...' });
  let added = 0;
  try {
    added = await addTracksToPlaylist(playlistId, videoIds, (done) =>
      report({ stage: 'creating', done: done + 1, total: videoIds.length + 1, text: 'Adding tracks...' }),
    );
  } catch (error) {
    added = error instanceof PlaylistAddError ? error.added : 0;
  }
  report({
    stage: 'creating',
    done: added + 1,
    total: videoIds.length + 1,
    text: added < videoIds.length ? 'Playlist saved part way.' : 'Playlist saved.',
  });
  return { ...base, added, playlistId, duplicate: false, created: true };
}

// ---- Spotify ---------------------------------------------------------------------

async function readSpotify(id: string, report: Report): Promise<SourcePlaylist> {
  const info = await fetchSpotifyPlaylistInfo(id);
  let source: SpotifyTrack[] = [];
  let total = info.total;
  let partial = false;

  report({ stage: 'reading', done: 0, total, text: 'Reading playlist...' });
  try {
    source = await fetchSpotifyTracks(id, (soFar, pageTotal) => {
      source = soFar;
      total = pageTotal || info.total;
      report({ stage: 'reading', done: soFar.length, total, text: 'Reading playlist...' });
    });
  } catch (error) {
    // A read that stopped part way keeps its songs: they are already read and
    // are matched and added below, so a dropped connection costs the rest of
    // the list rather than the whole import.
    partial = true;
    source = error instanceof SpotifyReadError ? error.partial : source;
    if (!source.length) throw error;
    total = Math.max(total, source.length);
  }

  const results: (Track | null)[] = new Array(source.length).fill(null);
  const unmatched: string[] = [];
  let done = 0;
  let cursor = 0;
  report({ stage: 'matching', done: 0, total: source.length, text: 'Matching tracks...' });

  const worker = async () => {
    for (;;) {
      const index = cursor++;
      const spotify = source[index];
      if (!spotify) return;
      let found: Track | null = null;
      try {
        found = await matchStrict(spotify);
      } catch {
        // A failed search is an unmatched row, not a failed import.
        found = null;
      }
      results[index] = found;
      if (!found) unmatched.push(labelOf(spotify));
      done += 1;
      report({ stage: 'matching', done, total: source.length, text: 'Matching tracks...' });
    }
  };

  await Promise.all(Array.from({ length: Math.min(MATCH_PARALLELISM, source.length) }, worker));

  // One song once: two rows that come back with the same video (a track and
  // its remaster, a single and its album cut) would otherwise add it twice and
  // count it twice. The first row keeps it, in the source's order.
  const seen = new Set<string>();
  const tracks: Track[] = [];
  let duplicates = 0;
  for (const track of results) {
    if (!track) continue;
    if (seen.has(track.videoId)) {
      duplicates += 1;
      continue;
    }
    seen.add(track.videoId);
    tracks.push(track);
  }

  // Spotify's total counts entries its own API would not return (local files,
  // removed items). They cannot be matched or named, but leaving them out of
  // the total would make the summary claim a shorter playlist than the source.
  const considered = Math.max(total, source.length);
  return {
    name: info.name,
    description: info.description ?? null,
    thumbnail: info.imageUrl,
    total: considered,
    tracks,
    duplicates,
    unmatched,
    unavailable: Math.max(0, considered - source.length),
    partial,
  };
}

/**
 * The YouTube Music song that really is [source], or null.
 *
 * Unlike the playlist page's convenience matcher, this never falls back to the
 * first search hit: [best] already rejects a candidate whose title, version,
 * credit or runtime disagree, so its answer is the only one kept.
 */
async function matchStrict(source: SpotifyTrack): Promise<Track | null> {
  const target = {
    title: source.title,
    artist: source.artist,
    durationSec: source.durationMs > 0 ? Math.round(source.durationMs / 1000) : null,
    album: source.album,
  };
  // The title with the credit's first artist, then the title alone, then the
  // title in another script (queries()): a Spotify credit lists featured
  // artists that YouTube's title doesn't repeat, and searching the whole
  // credit then finds nothing at all. Only a candidate [best] accepts is ever
  // returned, so a wider search can lose a match but never add a wrong song.
  for (const query of queries(target)) {
    let candidates: Track[];
    try {
      candidates = await searchSongs(query);
    } catch {
      continue;
    }
    if (!candidates.length) continue;
    const pick = best(
      candidates.map((candidate) => ({ ...candidateOf(candidate), track: candidate })),
      target,
    );
    if (pick) return { ...pick.track, thumbnail: pick.track.thumbnail ?? source.imageUrl };
  }
  return null;
}

function labelOf(track: SpotifyTrack): string {
  return track.artist.trim() ? `${track.title} — ${track.artist}` : track.title;
}

// ---- YouTube ---------------------------------------------------------------------

async function readYouTube(listId: string, report: Report): Promise<SourcePlaylist> {
  const yt = await getSignedInnertube();
  const browseId = `VL${listId.replace(/^VL/, '')}`;
  let page: YTMusic.Playlist = await yt.music.getPlaylist(browseId);
  const header = mapPlaylist(browseId, page);
  const expected = parseTrackCount(header.meta);
  report({ stage: 'reading', done: 0, total: expected, text: 'Importing playlist...' });

  const tracks: Track[] = [];
  const unmatched: string[] = [];
  let unavailable = 0;
  let read = 0;

  // A long playlist arrives in pages; read all of it so the created playlist
  // keeps the source's order and length.
  for (let pages = 0; ; pages++) {
    for (const item of page.items) {
      read += 1;
      const track = mapTrack(item);
      if (track && !UNAVAILABLE_TITLE.test(track.title.trim())) {
        tracks.push(track);
      } else {
        unavailable += 1;
        unmatched.push(track?.title.trim() || titleOf(item) || 'Unavailable video');
      }
    }
    report({
      stage: 'reading',
      done: read,
      total: expected || read,
      text: 'Reading playlist...',
    });
    if (!page.has_continuation || pages >= 99) break;
    page = await page.getContinuation();
  }

  return {
    name: header.title || 'YouTube playlist',
    description: header.description,
    thumbnail: header.thumbnail,
    total: read,
    tracks,
    duplicates: 0,
    unmatched,
    unavailable,
    partial: false,
  };
}

/** "24 songs • 1 hour, 32 minutes" → 24. */
function parseTrackCount(meta: string): number {
  const match = /([\d.,]+)\s*(?:songs?|tracks?|videos?|episodes?)\b/i.exec(meta);
  const value = match?.[1];
  if (!value) return 0;
  const count = Number(value.replace(/[.,]/g, ''));
  return Number.isFinite(count) ? count : 0;
}

function titleOf(item: unknown): string | null {
  const title = (item as { title?: unknown } | null)?.title;
  if (typeof title === 'string') return title.trim() || null;
  if (title && typeof title === 'object') {
    const text = String(title);
    return text && text !== '[object Object]' ? text.trim() || null : null;
  }
  return null;
}

// ---- Library ---------------------------------------------------------------------

/**
 * An existing playlist with [title] holding exactly [videoIds], if any.
 *
 * A name alone is too weak a signal on a music library ("Road Trip" is
 * common), so the candidate's tracks are read and compared as a set. A failed
 * read means "not a duplicate": it is better to make a second playlist than to
 * block a real import.
 */
async function findExisting(title: string, videoIds: string[]): Promise<string | null> {
  if (!videoIds.length) return null;
  try {
    const key = playlistTitleKey(title);
    const candidates = (await fetchLibraryPlaylists()).filter(
      (item) => item.kind === 'playlist' && playlistTitleKey(item.title) === key,
    );
    const wanted = new Set(videoIds);
    for (const candidate of candidates) {
      const ids = await playlistVideoIds(candidate.id);
      if (ids.length === wanted.size && ids.every((id) => wanted.has(id))) {
        return candidate.id.replace(/^VL/, '');
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** Every video id in a YouTube Music playlist, page by page. */
async function playlistVideoIds(id: string): Promise<string[]> {
  let { page, more } = await fetchPlaylist(id.startsWith('VL') ? id : `VL${id}`);
  const ids = page.tracks.map((track) => track.videoId);
  while (more) {
    const chunk = await more();
    ids.push(...chunk.data.map((track) => track.videoId));
    more = chunk.next;
  }
  return ids;
}
