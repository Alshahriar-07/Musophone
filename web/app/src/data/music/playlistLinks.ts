/**
 * Links for the playlist page's Create / Add flows.
 *
 * Only addresses, never ids, are accepted from the user: a pasted playlist
 * link is checked against the host it claims to come from and reduced to the
 * id the existing importers already use. Nothing here reaches the network.
 */

export type PlaylistSource = 'spotify' | 'youtube';

export const SPOTIFY_PLAYLIST_PLACEHOLDER = 'Paste Spotify playlist link here...';
export const YOUTUBE_PLAYLIST_PLACEHOLDER = 'Paste YouTube playlist link here...';

/** Spotify ids are 22 base-62 characters. */
const SPOTIFY_ID = /^[A-Za-z0-9]{22}$/;

/** YouTube list ids are opaque but never empty; 2 characters covers WL/LL/LM. */
const YOUTUBE_LIST_ID = /^[A-Za-z0-9_-]{2,}$/;

const SPOTIFY_HOSTS = new Set(['open.spotify.com', 'spotify.com', 'play.spotify.com']);
const YOUTUBE_HOSTS = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']);

function asUrl(value: string): URL | null {
  const text = value.trim();
  if (!text) return null;
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
}

/**
 * The playlist id in a Spotify playlist link, or null.
 *
 * Accepts `https://open.spotify.com/playlist/{id}`, the locale-prefixed form
 * (`/intl-de/playlist/{id}`), and the `spotify:playlist:{id}` URI.
 */
export function parseSpotifyPlaylistUrl(input: string): string | null {
  const text = input.trim();
  if (text.toLowerCase().startsWith('spotify:playlist:')) {
    const id = text.slice('spotify:playlist:'.length);
    return SPOTIFY_ID.test(id) ? id : null;
  }
  const url = asUrl(text);
  if (!url || !SPOTIFY_HOSTS.has(url.hostname.toLowerCase())) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  const at = parts.lastIndexOf('playlist');
  const id = at >= 0 ? parts[at + 1] : undefined;
  return id && SPOTIFY_ID.test(id) ? id : null;
}

/**
 * The playlist id in a YouTube playlist link, or null.
 *
 * Accepts `youtube.com`, `www.youtube.com`, `m.youtube.com` and
 * `music.youtube.com` links with a `list` parameter, including a watch link
 * that also carries one. YouTube mixes (`RD…`) are allowed: they are ordinary
 * list ids to the importer.
 */
export function parseYouTubePlaylistUrl(input: string): string | null {
  const url = asUrl(input);
  if (!url || !YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null;
  const list = url.searchParams.get('list')?.trim() ?? '';
  return YOUTUBE_LIST_ID.test(list) ? list : null;
}

/** Case- and whitespace-insensitive title key, for spotting an existing import. */
export function playlistTitleKey(title: string): string {
  return title.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ');
}

/** The existing playlist route, from an id with or without its VL prefix. */
export function playlistHref(id: string): string {
  const bare = id.replace(/^VL/, '');
  return `/playlist/${encodeURIComponent(`VL${bare}`)}`;
}
