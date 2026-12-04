import type { SpotifyPlaylist, SpotifyTrack } from '@musophone/shared/bridge';
import { best, type MatchCandidate } from '@/data/match/trackMatcher';
import { searchSongs } from '@/data/music/api';
import type { Track } from '@/data/music/types';
import { getBridge } from '@/extension/bridge';

/**
 * Spotify through the extension (prompt §7.1): the library, a playlist's
 * tracks, and matching each one to its YouTube Music song. Ports
 * SpotifyLibrary.kt's paging and SpotifyImporter.matchTrack.
 */

export const LIKED_ID = 'liked';

function bridge() {
  const b = getBridge();
  if (!b) throw new Error('The MusoPhone extension is not installed');
  return b;
}

/** Every playlist in the library, Liked Songs first, however many pages it takes. */
export async function fetchSpotifyPlaylists(): Promise<SpotifyPlaylist[]> {
  const out: SpotifyPlaylist[] = [];
  for (let offset = 0; ; ) {
    const page = await bridge().call('spotify.playlists', { offset }, { timeoutMs: 30_000 });
    out.push(...page.items);
    offset += page.raw;
    if (page.raw === 0 || offset >= page.total) break;
  }
  return out;
}

export function fetchSpotifyPlaylistInfo(playlistId: string) {
  return bridge().call('spotify.playlist', { playlistId }, { timeoutMs: 30_000 });
}

/** The most entries Spotify returns in one answer, so a shorter page is the last one. */
const PAGE = 100;
/** A runaway loop would be worse than a partial read. */
const MAX_PAGES = 400;

/** A read that stopped part way, keeping what it had already read. */
export class SpotifyReadError extends Error {
  readonly code = 'partial';

  constructor(
    message: string,
    /** The songs read before the failure; they are still importable. */
    readonly partial: SpotifyTrack[],
    /** The count the playlist itself reports, or 0 while it has not said. */
    readonly total: number,
  ) {
    super(message);
    this.name = 'SpotifyReadError';
  }
}

/**
 * Every track of a playlist, a page at a time (SpotifyLibrary.kt's paging).
 * [onPage] gets the running list after each page, so a long one fills in.
 *
 * The next request starts after the *entries* this one returned, not after the
 * parsed songs: a page holding a podcast episode returns fewer songs than
 * entries, and stepping by the songs would skip every row after it. The loop
 * ends when Spotify returns nothing, a short page once the reported total is
 * reached, or the page cap - never after the first page, unless it really is
 * the whole playlist.
 */
export async function fetchSpotifyTracks(
  playlistId: string,
  onPage: (soFar: SpotifyTrack[], total: number) => void,
): Promise<SpotifyTrack[]> {
  const out: SpotifyTrack[] = [];
  let total = 0;
  try {
    for (let pages = 0, offset = 0; pages < MAX_PAGES; pages++) {
      const page = await bridge().call('spotify.tracks', { playlistId, offset }, { timeoutMs: 30_000 });
      total = page.total || total;
      out.push(...page.items);
      onPage([...out], total);
      if (page.raw === 0) break;
      offset += page.raw;
      // A full page may still have more behind it, even when the count the
      // playlist reports has already been passed.
      if (page.raw < PAGE && offset >= total) break;
    }
  } catch (error) {
    // What was read stays: a playlist must not lose its first hundred songs
    // because the connection failed on its second page.
    throw new SpotifyReadError(
      error instanceof Error ? error.message : 'Spotify stopped answering',
      out,
      total,
    );
  }
  return out;
}

/** A Spotify row as a list row, before its YouTube Music version is known. */
export function pendingTrack(track: SpotifyTrack, unavailable: 'matching' | 'missing' = 'matching'): Track {
  return {
    videoId: `spotify:${track.id}`,
    title: track.title,
    artists: track.artist ? track.artist.split(', ').map((name) => ({ name, id: null })) : [],
    album: track.album ? { name: track.album, id: null } : null,
    durationSec: track.durationMs > 0 ? Math.round(track.durationMs / 1000) : null,
    explicit: false,
    thumbnail: track.imageUrl,
    index: null,
    plays: null,
    unavailable,
  };
}

export function candidateOf(track: Track): MatchCandidate {
  return {
    title: track.title,
    artist: track.artists.map((a) => a.name).join(', '),
    durationSec: track.durationSec,
    album: track.album?.name ?? null,
    explicit: track.explicit,
  };
}

const matched = new Map<string, Track | null>();

/**
 * The YouTube Music song that is [track], or null if there is none:
 * the best candidate by title, artist, length and album, and failing that
 * the search's first hit (SpotifyImporter.matchTrack).
 */
export async function matchToYouTube(track: SpotifyTrack): Promise<Track | null> {
  if (matched.has(track.id)) return matched.get(track.id)!;
  const query = [track.title, track.artist].filter((s) => s.trim()).join(' ');
  const candidates = await searchSongs(query);
  const target = {
    title: track.title,
    artist: track.artist,
    durationSec: track.durationMs > 0 ? Math.round(track.durationMs / 1000) : null,
    album: track.album,
  };
  const scored = best(candidates.map((c) => ({ ...candidateOf(c), track: c })), target);
  const found = scored?.track ?? candidates[0] ?? null;
  const result = found && { ...found, thumbnail: found.thumbnail ?? track.imageUrl };
  matched.set(track.id, result);
  return result;
}

// ---- Canvas (SpotifyCanvas / DesktopSpotifyCanvas) ---------------------------------

const canvases = new Map<string, string | null>();

/**
 * The looping clip Spotify shows behind [track], or null. The Spotify
 * counterpart is found with the same matcher, so a cover or a remix never
 * lends its canvas to the original.
 */
export async function fetchCanvas(track: { videoId: string; title: string; artist: string; durationSec: number }): Promise<string | null> {
  if (canvases.has(track.videoId)) return canvases.get(track.videoId)!;
  const hits = await bridge().call('spotify.searchTracks', { query: `${track.title} ${track.artist}` }, { timeoutMs: 20_000 });
  const pick = best(
    hits.map((h) => ({
      title: h.title,
      artist: h.artist,
      durationSec: h.durationMs > 0 ? Math.round(h.durationMs / 1000) : null,
      album: h.album,
      id: h.id,
    })),
    { title: track.title, artist: track.artist, durationSec: track.durationSec > 0 ? Math.round(track.durationSec) : null },
  );
  const url = pick ? (await bridge().call('spotify.canvas', { trackId: pick.id }, { timeoutMs: 20_000 })).url : null;
  canvases.set(track.videoId, url);
  if (canvases.size > 200) canvases.delete(canvases.keys().next().value!);
  return url;
}
