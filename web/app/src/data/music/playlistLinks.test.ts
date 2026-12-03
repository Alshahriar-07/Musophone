import { describe, expect, it } from 'vitest';
import {
  parseSpotifyPlaylistUrl,
  parseYouTubePlaylistUrl,
  playlistHref,
  playlistTitleKey,
} from './playlistLinks';

describe('parseSpotifyPlaylistUrl', () => {
  it('accepts a standard playlist link', () => {
    expect(parseSpotifyPlaylistUrl('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M')).toBe(
      '37i9dQZF1DXcBWIGoYBM5M',
    );
  });

  it('accepts locale prefixes, query strings and the Spotify URI', () => {
    expect(parseSpotifyPlaylistUrl('https://open.spotify.com/intl-de/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc')).toBe(
      '37i9dQZF1DXcBWIGoYBM5M',
    );
    expect(parseSpotifyPlaylistUrl('spotify:playlist:37i9dQZF1DXcBWIGoYBM5M')).toBe('37i9dQZF1DXcBWIGoYBM5M');
  });

  it('rejects albums, other hosts and malformed ids', () => {
    expect(parseSpotifyPlaylistUrl('https://open.spotify.com/album/37i9dQZF1DXcBWIGoYBM5M')).toBeNull();
    expect(parseSpotifyPlaylistUrl('https://example.com/playlist/37i9dQZF1DXcBWIGoYBM5M')).toBeNull();
    expect(parseSpotifyPlaylistUrl('https://open.spotify.com/playlist/short')).toBeNull();
    expect(parseSpotifyPlaylistUrl('')).toBeNull();
  });
});

describe('parseYouTubePlaylistUrl', () => {
  const list = 'PLBCF2DAC6FFB574DE';

  it('accepts www, bare, mobile and music hosts', () => {
    for (const host of ['www.youtube.com', 'youtube.com', 'm.youtube.com', 'music.youtube.com']) {
      expect(parseYouTubePlaylistUrl(`https://${host}/playlist?list=${list}`)).toBe(list);
    }
  });

  it('accepts a watch link that carries a list', () => {
    expect(parseYouTubePlaylistUrl(`https://www.youtube.com/watch?v=abc123&list=${list}`)).toBe(list);
  });

  it('rejects other hosts, missing lists and empty lists', () => {
    expect(parseYouTubePlaylistUrl(`https://example.com/playlist?list=${list}`)).toBeNull();
    expect(parseYouTubePlaylistUrl('https://www.youtube.com/playlist')).toBeNull();
    expect(parseYouTubePlaylistUrl('https://www.youtube.com/playlist?list=')).toBeNull();
    expect(parseYouTubePlaylistUrl('')).toBeNull();
  });
});

describe('playlistTitleKey', () => {
  it('folds case, unicode width and repeated spaces', () => {
    expect(playlistTitleKey('  My   Playlist  ')).toBe('my playlist');
    expect(playlistTitleKey('Ｍy Playlist')).toBe('my playlist');
  });
});

describe('playlistHref', () => {
  it('adds the VL prefix once', () => {
    expect(playlistHref('PL123')).toBe('/playlist/VLPL123');
    expect(playlistHref('VLPL123')).toBe('/playlist/VLPL123');
  });
});
