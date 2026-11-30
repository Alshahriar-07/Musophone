'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const { BrowserWindow, app, session } = require('electron');
const { nodeRequest } = require('./http.cjs');
const { createStore } = require('./store.cjs');

/**
 * Spotify, natively, with the user's own open.spotify.com session.
 *
 * This is a port of the companion extension's proven flow: the `sp_dc` cookie
 * is read from the app's own session (never sent to the page), the web
 * player's TOTP scheme mints a token from it, and the Pathfinder queries that
 * the web player itself uses read the library, playlists, search and canvas.
 * The page only ever receives playlists, tracks and URLs.
 */

const WEB_PLAYER = 'https://open.spotify.com';
const CDN = 'https://open.spotifycdn.com/cdn/build/web-player/';
const PATHFINDER = 'https://api-partner.spotify.com/pathfinder/v2/query';
const CLIENT_TOKEN = 'https://clienttoken.spotify.com/v1/clienttoken';
const SPOTIFY_ORIGIN = 'https://open.spotify.com';
const CHROME_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36';

const LIKED_ID = 'liked';
const LIKED_COVER = 'https://misc.scdn.co/liked-songs/liked-songs-640.png';

/** The last known-good query hashes; a live read of the web player replaces them. */
const KNOWN_HASHES = {
  libraryV3: '390c78e5b951029bad359785e69b07b536a509c581cbcd0aded5e5067f187455',
  fetchPlaylist: '21ea11a6ac75a5f3e01fd365d29c18e0a4a8b7dc09f89bbb5d73910190c6acaf',
  fetchLibraryTracks: '087278b20b743578a6262c2b0b4bcd20d879c503cc359a2285baf083ef944240',
  canvas: '575138ab27cd5c1b3e54da54d0a7cc8d85485402de26340c2145f0f6bb5e7a9f',
  searchTracks: 'b02683192a98dde7966b5e6655a79eeb62713eab703eda9902c932818dd52751',
  profileAttributes: '08ffb4730af3746e04a8301396f20875dbbce10c75243803091a9274eacc8ac0',
};
const OPERATIONS = Object.keys(KNOWN_HASHES);
const KNOWN_SECRET = {
  version: 12,
  codes: [107, 81, 49, 57, 67, 93, 87, 81, 69, 67, 40, 93, 48, 50, 46, 91, 94, 113, 41, 47],
};

const FOUND_TTL_MS = 12 * 60 * 60_000;
const MISSED_TTL_MS = 30 * 60_000;
const RETRY_MS = 60_000;

class SpotifyAuthError extends Error {
  constructor(message) {
    super(message);
    this.code = 'unauthenticated';
  }
}

let store = null;
let cacheStore = null;
function prefs() {
  store ??= createStore(path.join(app.getPath('userData'), 'spotify-auth.json'), { connected: true, deviceId: null });
  return store.get();
}
function cacheFile() {
  cacheStore ??= createStore(path.join(app.getPath('userData'), 'spotify-cache.json'), { webPlayer: null });
  return cacheStore;
}

async function sessionCookie(name) {
  try {
    const [cookie] = await session.defaultSession.cookies.get({ url: `${WEB_PLAYER}/`, name });
    return cookie && cookie.value ? cookie.value : null;
  } catch {
    return null;
  }
}

// ---- Web player values --------------------------------------------------------

function unescapeJs(body) {
  return body.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g, (_, esc) => {
    if (esc[0] === 'u') return String.fromCodePoint(parseInt(esc.replace(/[u{}]/g, ''), 16));
    if (esc[0] === 'x') return String.fromCharCode(parseInt(esc.slice(1), 16));
    const map = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', 0: '\0' };
    return map[esc] ?? esc;
  });
}

function secretsIn(script) {
  return [...script.matchAll(/\{secret:(['"])((?:\\.|(?!\1).)*)\1,version:(\d+)\}/g)]
    .map((match) => ({ version: Number(match[3]), codes: [...unescapeJs(match[2])].map((char) => char.charCodeAt(0)) }))
    .sort((a, b) => b.version - a.version);
}

function queryHashIn(script, operation) {
  return script.match(new RegExp(`["']${operation}["']\\s*,\\s*["']query["']\\s*,\\s*["']([0-9a-f]{64})["']`))?.[1] ?? null;
}

async function fetchText(url) {
  try {
    const response = await nodeRequest({ url, headers: { Accept: 'text/html,*/*', 'User-Agent': CHROME_UA } });
    return response.status === 200 ? response.body.toString('utf8') : null;
  } catch {
    return null;
  }
}

async function readWebPlayer() {
  const html = (await fetchText(`${WEB_PLAYER}/`)) || '';
  let clientVersion = '';
  const config = html.match(/<script id="appServerConfig" type="text\/plain">([^<]+)<\/script>/)?.[1];
  if (config) {
    try {
      clientVersion = JSON.parse(Buffer.from(config, 'base64').toString('utf8')).clientVersion || '';
    } catch {
      /* stays empty */
    }
  }
  const bundleUrl = html.match(/https:\/\/open\.spotifycdn\.com\/cdn\/build\/web-player\/web-player\.[0-9a-f]+\.js/)?.[0];
  const bundle = bundleUrl ? (await fetchText(bundleUrl)) || '' : '';
  let searchChunk = '';
  const searchId = bundle.match(/(\d+):"xpui-routes-search"/)?.[1];
  if (searchId) {
    for (const [, part] of bundle.matchAll(new RegExp(`\\b${searchId}:"([0-9a-f]{8})"`, 'g'))) {
      searchChunk = (await fetchText(`${CDN}xpui-routes-search.${part}.js`)) || '';
      if (searchChunk) break;
    }
  }
  const secret = secretsIn(bundle)[0];
  const hashes = {};
  for (const operation of OPERATIONS) hashes[operation] = queryHashIn(bundle, operation) || queryHashIn(searchChunk, operation) || KNOWN_HASHES[operation];
  return {
    clientVersion: clientVersion || '1.2.77.0',
    secret: secret || KNOWN_SECRET,
    hashes,
    complete: !!secret && !!clientVersion && OPERATIONS.every((operation) => !!queryHashIn(bundle, operation) || !!queryHashIn(searchChunk, operation)),
    at: Date.now(),
  };
}

let webPlayerMemory = null;
async function webPlayer(force = false) {
  if (!force) {
    if (!webPlayerMemory) webPlayerMemory = cacheFile().get().webPlayer || null;
    const cached = webPlayerMemory;
    if (cached && Date.now() - cached.at < (cached.complete ? FOUND_TTL_MS : MISSED_TTL_MS)) return cached;
  }
  webPlayerMemory = await readWebPlayer();
  cacheFile().update({ webPlayer: webPlayerMemory });
  return webPlayerMemory;
}

// ---- Tokens -------------------------------------------------------------------

function totp(codes, epochMs) {
  const key = Buffer.from(codes.map((code, index) => code ^ ((index % 33) + 9)).join(''), 'utf8');
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(epochMs / 1000 / 30)));
  const hash = crypto.createHmac('sha1', key).update(counter).digest();
  const offset = hash[hash.length - 1] & 0x0f;
  const binary =
    ((hash[offset] & 0x7f) << 24) | (hash[offset + 1] << 16) | (hash[offset + 2] << 8) | hash[offset + 3];
  return String(binary % 1_000_000).padStart(6, '0');
}

let access = null;
let client = null;
let minting = null;
let retryAfter = 0;

function invalidateTokens() {
  access = null;
  client = null;
}

async function accessToken(force = false) {
  const cookie = await sessionCookie('sp_dc');
  if (access && access.cookie !== cookie) invalidateTokens();
  if (!force && access && Date.now() < access.expiresAt - 30_000) return access;
  if (!cookie) throw new SpotifyAuthError('Not signed in to Spotify.');
  if (Date.now() < retryAfter) throw new SpotifyAuthError('Spotify would not mint a token; trying again shortly.');
  minting ??= mint(cookie).finally(() => {
    minting = null;
  });
  return minting;
}

async function mint(cookie) {
  for (const force of [false, true]) {
    const player = await webPlayer(force);
    const code = totp(player.secret.codes, Date.now());
    const query = new URLSearchParams({
      reason: 'init',
      productType: 'web-player',
      totp: code,
      totpServer: code,
      totpVer: String(player.secret.version),
    });
    let body = {};
    let status = 0;
    try {
      const response = await nodeRequest({
        url: `${WEB_PLAYER}/api/token?${query}`,
        headers: {
          Accept: 'application/json',
          Cookie: `sp_dc=${cookie}`,
          Origin: SPOTIFY_ORIGIN,
          Referer: `${SPOTIFY_ORIGIN}/`,
          'User-Agent': CHROME_UA,
        },
      });
      status = response.status;
      body = JSON.parse(response.body.toString('utf8'));
    } catch (error) {
      if (error && error.code === 'unauthenticated') throw error;
      status = 0;
    }
    if (body.totpVerExpired && !force) continue;
    if (status === 401) throw new SpotifyAuthError('Your Spotify session has expired. Sign in again.');
    if (body.isAnonymous) throw new SpotifyAuthError('Not signed in to Spotify.');
    if (body.accessToken) {
      access = {
        token: body.accessToken,
        expiresAt: body.accessTokenExpirationTimestampMs || Date.now() + 3_600_000,
        clientId: body.clientId || null,
        cookie,
      };
      return access;
    }
    if (force) break;
  }
  retryAfter = Date.now() + RETRY_MS;
  throw new SpotifyAuthError('Spotify would not mint a token');
}

function deviceId() {
  const known = prefs().deviceId;
  if (known) return known;
  const id = crypto.randomUUID().replaceAll('-', '');
  store.update({ deviceId: id });
  return id;
}

async function clientToken() {
  if (client && Date.now() < client.expiresAt - 30_000) return client.token;
  const bearer = await accessToken();
  if (!bearer.clientId) return null;
  const player = await webPlayer();
  try {
    const response = await nodeRequest({
      url: CLIENT_TOKEN,
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Origin: SPOTIFY_ORIGIN,
        Referer: `${SPOTIFY_ORIGIN}/`,
        'User-Agent': CHROME_UA,
      },
      body: JSON.stringify({
        client_data: {
          client_version: player.clientVersion,
          client_id: bearer.clientId,
          js_sdk_data: {
            device_brand: 'unknown',
            device_model: 'unknown',
            os: 'windows',
            os_version: 'unknown',
            device_id: deviceId(),
            device_type: 'computer',
          },
        },
      }),
    });
    const body = JSON.parse(response.body.toString('utf8'));
    if (body.response_type !== 'RESPONSE_GRANTED_TOKEN_RESPONSE' || !body.granted_token?.token) return null;
    client = {
      token: body.granted_token.token,
      expiresAt: Date.now() + (body.granted_token.expires_after_seconds || 3600) * 1000,
    };
    return client.token;
  } catch {
    return null;
  }
}

// ---- Pathfinder ---------------------------------------------------------------

async function gql(operation, variables, retried = false) {
  const bearer = await accessToken();
  const player = await webPlayer();
  const clientTok = await clientToken();
  const response = await nodeRequest({
    url: PATHFINDER,
    method: 'POST',
    headers: {
      Authorization: `Bearer ${bearer.token}`,
      Accept: 'application/json',
      'Content-Type': 'application/json;charset=UTF-8',
      'App-Platform': 'WebPlayer',
      Origin: SPOTIFY_ORIGIN,
      Referer: `${SPOTIFY_ORIGIN}/`,
      'User-Agent': CHROME_UA,
      ...(clientTok && { 'Client-Token': clientTok }),
    },
    body: JSON.stringify({
      variables,
      operationName: operation,
      extensions: { persistedQuery: { version: 1, sha256Hash: player.hashes[operation] } },
    }),
  });
  if (response.status === 401 && !retried) {
    invalidateTokens();
    return gql(operation, variables, true);
  }
  let body = null;
  try {
    body = JSON.parse(response.body.toString('utf8'));
  } catch {
    body = null;
  }
  const errors = (body && body.errors ? body.errors : []).map((error) => error.message || '');
  if (errors.some((message) => /PersistedQueryNotFound/i.test(message)) && !retried) {
    await webPlayer(true);
    return gql(operation, variables, true);
  }
  if (response.status < 200 || response.status >= 300) throw new Error(`Spotify ${operation} failed (${response.status})`);
  if (!body) throw new Error(`Spotify ${operation} answered with something other than JSON`);
  if (errors.length && !body.data) throw new Error(errors.join('; '));
  return body;
}

// ---- Parsing ------------------------------------------------------------------

const obj = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : null);
const arr = (value) => (Array.isArray(value) ? value : []);
const str = (value) => (typeof value === 'string' ? value : null);
const num = (value) => (typeof value === 'number' ? value : null);
const at = (value, ...keys) => keys.reduce((node, key) => obj(node)?.[key], value);

function largest(sources) {
  let best = null;
  for (const source of arr(sources)) {
    const url = str(at(source, 'url'));
    const width = num(at(source, 'width')) || 0;
    if (url && (!best || width > best.width)) best = { url, width };
  }
  return best ? best.url : null;
}

function sized(sources, min = 300) {
  const list = arr(sources)
    .map((source) => ({ url: str(at(source, 'url')), width: num(at(source, 'width')) || 0 }))
    .filter((source) => !!source.url)
    .sort((a, b) => a.width - b.width);
  const found = list.find((source) => source.width >= min) || list[list.length - 1];
  return found ? found.url : null;
}

function artistsOf(data) {
  return arr(at(data, 'artists', 'items'))
    .map((artist) => str(at(artist, 'profile', 'name')))
    .filter((name) => !!(name && name.trim()))
    .join(', ');
}

function trackOf(data, uri) {
  const title = (str(at(data, 'name')) || '').trim();
  if (!title || !uri) return null;
  const album = obj(at(data, 'albumOfTrack'));
  return {
    id: uri.split(':').pop(),
    title,
    artist: artistsOf(data),
    album: str(at(album, 'name')),
    durationMs:
      num(at(data, 'trackDuration', 'totalMilliseconds')) || num(at(data, 'duration', 'totalMilliseconds')) || 0,
    imageUrl: sized(at(album, 'coverArt', 'sources')),
  };
}

function parsePlaylistPage(root) {
  const library = obj(at(root, 'data', 'me', 'libraryV3'));
  if (!library) throw new Error('Spotify library response was empty');
  const raw = arr(library.items);
  const items = [];
  for (const entry of raw) {
    const wrapper = obj(at(entry, 'item'));
    if (!wrapper || !(str(wrapper.__typename) || '').toLowerCase().includes('playlist')) continue;
    const data = obj(wrapper.data);
    if (str(data && data.__typename) !== 'Playlist') continue;
    const uri = str(wrapper._uri);
    const name = str(data && data.name);
    if (!uri || !name || !name.trim()) continue;
    items.push({
      id: uri.split(':').pop(),
      name,
      owner: str(at(data, 'ownerV2', 'data', 'name')),
      imageUrl: largest(at(arr(at(data, 'images', 'items'))[0], 'sources')),
    });
  }
  return { items, total: num(library.totalCount) ?? raw.length, raw: raw.length };
}

function parseTrackPage(root) {
  const content = obj(at(root, 'data', 'playlistV2', 'content'));
  if (!content) throw new Error('Spotify playlist response was empty');
  const raw = arr(content.items);
  const items = [];
  for (const entry of raw) {
    const data = at(entry, 'itemV2', 'data');
    const track = trackOf(data, str(at(data, 'uri')) || str(at(data, '_uri')));
    if (track) items.push(track);
  }
  return { items, total: num(content.totalCount) ?? raw.length, raw: raw.length };
}

function parseLikedPage(root) {
  const tracks = obj(at(root, 'data', 'me', 'library', 'tracks'));
  if (!tracks) throw new Error('Spotify liked songs response was empty');
  const raw = arr(tracks.items);
  const items = [];
  for (const entry of raw) {
    const wrapper = at(entry, 'track');
    const data = at(wrapper, 'data');
    const track = trackOf(data, str(at(wrapper, '_uri')) || str(at(data, 'uri')));
    if (track) items.push(track);
  }
  return { items, total: num(tracks.totalCount) ?? raw.length, raw: raw.length };
}

function parseSearchTracks(root) {
  const items = [];
  for (const entry of arr(at(root, 'data', 'searchV2', 'tracksV2', 'items'))) {
    const track = trackOf(at(entry, 'item', 'data'), str(at(entry, 'item', 'data', 'uri')));
    if (track) items.push(track);
  }
  return items;
}

function parseCanvas(root) {
  const url = str(at(root, 'data', 'trackUnion', 'canvas', 'url'));
  return url && url.startsWith('https://') && /\.mp4(?:[?#]|$)/i.test(url) ? url : null;
}

// ---- What the bridge serves ---------------------------------------------------

async function playlists(offset = 0) {
  const page = parsePlaylistPage(
    await gql('libraryV3', {
      filters: ['Playlists'],
      order: null,
      textFilter: '',
      features: ['LIKED_SONGS', 'YOUR_EPISODES_V2', 'PRERELEASES', 'EVENTS'],
      limit: 50,
      offset,
      flatten: true,
      expandedFolders: [],
      folderUri: null,
      includeFoldersWhenFlattening: false,
    }),
  );
  if (offset === 0) page.items.unshift({ id: LIKED_ID, name: 'Liked Songs', owner: null, imageUrl: LIKED_COVER });
  return page;
}

async function tracks(playlistId, offset = 0) {
  if (playlistId === LIKED_ID) return parseLikedPage(await gql('fetchLibraryTracks', { offset, limit: 100 }));
  return parseTrackPage(
    await gql('fetchPlaylist', { uri: `spotify:playlist:${playlistId}`, offset, limit: 100, enableWatchFeedEntrypoint: false }),
  );
}

async function playlistInfo(playlistId) {
  if (playlistId === LIKED_ID) {
    const page = parseLikedPage(await gql('fetchLibraryTracks', { offset: 0, limit: 1 }));
    return { name: 'Liked Songs', owner: null, imageUrl: LIKED_COVER, total: page.total };
  }
  const root = await gql('fetchPlaylist', { uri: `spotify:playlist:${playlistId}`, offset: 0, limit: 1, enableWatchFeedEntrypoint: false });
  const playlist = obj(at(root, 'data', 'playlistV2'));
  return {
    name: str(playlist && playlist.name) || 'Playlist',
    owner: str(at(playlist, 'ownerV2', 'data', 'name')),
    imageUrl: largest(at(arr(at(playlist, 'images', 'items'))[0], 'sources')),
    total: num(at(playlist, 'content', 'totalCount')) || 0,
  };
}

async function searchTracks(query) {
  return parseSearchTracks(
    await gql('searchTracks', {
      searchTerm: query,
      offset: 0,
      limit: 10,
      numberOfTopResults: 5,
      includeAudiobooks: false,
      includePreReleases: false,
      includeAuthors: false,
    }),
  );
}

async function canvas(trackId) {
  return parseCanvas(await gql('canvas', { trackUri: `spotify:track:${trackId}` }));
}

async function setConnected(connected) {
  store.update({ connected: !!connected });
  invalidateTokens();
  retryAfter = 0;
  profileCache = null;
  return authState(!!connected);
}

let profileCache = { key: null, value: null };

async function authState() {
  const cookie = await sessionCookie('sp_dc');
  const browserSignedIn = !!cookie;
  const { connected } = prefs();
  const base = { browserSignedIn, connected, signedIn: false, user: null, problem: null };
  if (!browserSignedIn || !connected) return base;
  try {
    if (!profileCache.value || profileCache.key !== cookie) {
      const profile = obj(at(await gql('profileAttributes', {}), 'data', 'me', 'profile'));
      profileCache = {
        key: cookie,
        value: {
          name: str(profile && profile.name) || str(profile && profile.username) || 'Spotify',
          avatarUrl: sized(at(profile, 'avatar', 'sources'), 64),
        },
      };
    }
    return { ...base, signedIn: true, user: profileCache.value };
  } catch (error) {
    return { ...base, problem: error instanceof Error ? error.message : String(error) };
  }
}

let loginWindow = null;

async function signIn(parent, logger) {
  if (loginWindow && !loginWindow.isDestroyed()) {
    loginWindow.focus();
    return authState();
  }
  await new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearInterval(timer);
      resolve();
    };
    loginWindow = new BrowserWindow({
      width: 520,
      height: 720,
      parent: parent && !parent.isDestroyed() ? parent : undefined,
      show: true,
      title: 'Sign in to Spotify',
      autoHideMenuBar: true,
      backgroundColor: '#0e0f12',
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, devTools: false },
    });
    loginWindow.webContents.setUserAgent(CHROME_UA);
    loginWindow.on('closed', () => {
      loginWindow = null;
      finish();
    });
    loginWindow
      .loadURL('https://accounts.spotify.com/en/login?continue=https%3A%2F%2Fopen.spotify.com%2F')
      .catch((error) => logger?.warn('Could not open the Spotify sign-in page:', error));
    timer = setInterval(async () => {
      if (!loginWindow || loginWindow.isDestroyed()) return;
      if (await sessionCookie('sp_dc')) {
        loginWindow.close();
        finish();
      }
    }, 1_500);
    setTimeout(finish, 5 * 60_000);
  });
  invalidateTokens();
  retryAfter = 0;
  profileCache = { key: null, value: null };
  return authState();
}

module.exports = {
  authState,
  signIn,
  setConnected,
  playlists,
  tracks,
  playlistInfo,
  searchTracks,
  canvas,
  LIKED_ID,
};
