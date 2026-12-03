'use strict';

const crypto = require('node:crypto');
const path = require('node:path');
const { BrowserWindow, session } = require('electron');
const { nodeRequest, toBridgeResponse } = require('./http.cjs');
const { createStore } = require('./store.cjs');

/**
 * YouTube Music, natively.
 *
 * The web player itself makes its anonymous InnerTube calls from the page;
 * this module serves what a page cannot: BotGuard's integrity call (YouTube
 * requires its own Origin there), the play-reporting pings, and — when the
 * user signs in through the desktop app — signed InnerTube calls with a
 * SAPISIDHASH over the session cookie, exactly as the companion extension did.
 * Cookies never leave the main process.
 */

const MUSIC_ORIGIN = 'https://music.youtube.com';
const SIGNING_COOKIES = ['SAPISID', '__Secure-3PAPISID', '__Secure-1PAPISID'];
const WEB_REMIX_VERSION = '1.20251006.03.00';
const MAX_LOGINS = 10;
const ACCOUNTS_TTL_MS = 10 * 60_000;
const REQUEST_TIMEOUT_MS = 20_000;
// Derived from the Chromium this build actually ships, so the sign-in page
// sees a coherent client instead of an Electron token or a version mismatch.
const CHROME_UA = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;

const ANONYMOUS_ALLOWED = [/^https:\/\/www\.youtube\.com\/api\/jnn\//];
const SIGNED_ALLOWED = [/^https:\/\/(music|www)\.youtube\.com\/youtubei\/v1\//];
const STATS = /^https:\/\/(s|music|www)\.youtube\.com\/api\/stats\/(playback|watchtime|atr)(\?|$)/;
const IDENTITY_HEADERS = ['authorization', 'cookie', 'x-goog-authuser', 'x-goog-pageid', 'x-origin', 'origin', 'referer'];

let store = null;
function preferences() {
  store ??= createStore(path.join(require('electron').app.getPath('userData'), 'yt-auth.json'), {
    connected: true,
    selectedChannelId: null,
  });
  return store;
}

function forbidden(url) {
  let label = url;
  try {
    const parsed = new URL(url);
    label = `${parsed.origin}${parsed.pathname}`;
  } catch {
    /* keep the raw string */
  }
  return Object.assign(new Error(`yt.fetch does not serve ${label}`), { code: 'forbidden' });
}

async function cookieJar(url) {
  try {
    return await session.defaultSession.cookies.get({ url });
  } catch {
    return [];
  }
}

async function cookieValue(name) {
  try {
    const [cookie] = await session.defaultSession.cookies.get({ url: `${MUSIC_ORIGIN}/`, name });
    return cookie && cookie.value ? cookie.value : null;
  } catch {
    return null;
  }
}

async function signingSecret() {
  for (const name of SIGNING_COOKIES) {
    const value = await cookieValue(name);
    if (value) return value;
  }
  return null;
}

async function cookieHeader(url) {
  const cookies = await cookieJar(url);
  return cookies.map((cookie) => `${cookie.name}=${cookie.value}`).join('; ');
}

function sapisidHash(secret, origin) {
  const timestamp = Math.floor(Date.now() / 1000);
  const digest = crypto.createHash('sha1').update(`${timestamp} ${secret} ${origin}`).digest('hex');
  return `SAPISIDHASH ${timestamp}_${digest}`;
}

class SignedOutError extends Error {
  constructor(message = 'Not signed in to YouTube Music.') {
    super(message);
    this.code = 'unauthenticated';
  }
}

async function signedRequest(url, init, identity, signAs) {
  const secret = await signingSecret();
  if (!secret) throw new SignedOutError('The desktop app is not signed in to YouTube.');
  const origin = signAs || new URL(url).origin;
  const headers = { ...(init.headers || {}) };
  headers.Authorization = sapisidHash(secret, origin);
  headers['X-Goog-AuthUser'] = identity.authUser;
  headers['X-Origin'] = origin;
  headers.Origin = origin;
  headers.Referer = `${origin}/`;
  if (identity.pageId) headers['X-Goog-PageId'] = identity.pageId;
  const cookies = await cookieHeader(url);
  if (cookies) headers.Cookie = cookies;
  return nodeRequest({ url, method: init.method || 'GET', headers, body: init.body, timeoutMs: REQUEST_TIMEOUT_MS });
}

async function musicApi(endpoint, identity) {
  const response = await signedRequest(
    `${MUSIC_ORIGIN}/youtubei/v1/${endpoint}?prettyPrint=false`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Youtube-Client-Name': '67',
        'X-Youtube-Client-Version': WEB_REMIX_VERSION,
      },
      body: JSON.stringify({
        context: { client: { clientName: 'WEB_REMIX', clientVersion: WEB_REMIX_VERSION, hl: 'en', gl: 'US' }, user: {} },
      }),
    },
    identity,
  );
  if (response.status < 200 || response.status >= 300) throw new Error(`HTTP ${response.status}`);
  return JSON.parse(response.body.toString('utf8'));
}

// ---- Account renderers (DesktopAccountParser) ---------------------------------

function renderers(root, key, out = []) {
  if (Array.isArray(root)) for (const item of root) renderers(item, key, out);
  else if (root && typeof root === 'object') {
    for (const [k, v] of Object.entries(root)) {
      if (k === key && v && typeof v === 'object' && !Array.isArray(v)) out.push(v);
      else renderers(v, key, out);
    }
  }
  return out;
}

function findString(root, key) {
  if (Array.isArray(root)) {
    for (const item of root) {
      const found = findString(item, key);
      if (found) return found;
    }
  } else if (root && typeof root === 'object') {
    for (const [k, v] of Object.entries(root)) {
      if (k === key && typeof v === 'string' && v) return v;
      const found = findString(v, key);
      if (found) return found;
    }
  }
  return null;
}

function text(node) {
  if (!node || typeof node !== 'object') return '';
  if (Array.isArray(node.runs)) return node.runs.map((run) => run.text || '').join('');
  return node.simpleText || '';
}

function photo(item) {
  const thumbnails = item && item.accountPhoto && item.accountPhoto.thumbnails;
  return Array.isArray(thumbnails) && thumbnails.length ? thumbnails[thumbnails.length - 1].url || null : null;
}

function channelKey(authUser, pageId) {
  return `${authUser}:${pageId || 'own'}`;
}

function parseChannels(root, authUser) {
  const channels = [];
  for (const item of renderers(root, 'accountItem')) {
    const name = text(item.accountName);
    if (!name) continue;
    const pageId = findString(item, 'pageId');
    const handle = text(item.channelHandle) || text(item.accountByline) || null;
    const id = channelKey(authUser, pageId);
    if (channels.some((channel) => channel.id === id)) continue;
    channels.push({
      id,
      name,
      handle,
      avatarUrl: photo(item),
      brand: pageId !== null,
      authUser,
      pageId,
      selectedOnWeb: item.isSelected === true,
    });
  }
  return channels;
}

function publicChannel({ id, name, handle, avatarUrl, brand }) {
  return { id, name, handle, avatarUrl, brand };
}

async function readLogin(authUser) {
  const identity = { authUser, pageId: null };
  let header;
  try {
    const menu = await musicApi('account/account_menu', identity);
    header = renderers(menu, 'activeAccountHeaderRenderer')[0];
    if (!header) return { account: null };
  } catch {
    return { account: null };
  }

  const name = text(header.accountName) || 'YouTube Music';
  const email = text(header.email) || null;
  const handle = text(header.channelHandle) || null;
  const avatarUrl = photo(header);
  let channels = [];
  try {
    channels = parseChannels(await musicApi('account/accounts_list', identity), authUser);
  } catch {
    // The channel switcher is not answered for every login.
  }
  if (!channels.length) {
    channels = [
      { id: channelKey(authUser, null), name, handle: handle || email, avatarUrl, brand: false, authUser, pageId: null, selectedOnWeb: true },
    ];
  }
  return { account: { authUser, name, email, avatarUrl, channels } };
}

async function webSessionIndex() {
  try {
    const response = await signedRequest(
      `${MUSIC_ORIGIN}/`,
      { headers: { Accept: 'text/html' } },
      { authUser: '0', pageId: null },
    );
    return /"SESSION_INDEX":"?(\d+)/.exec(response.body.toString('utf8'))?.[1] ?? null;
  } catch {
    return null;
  }
}

let cache = null;
let reading = null;

async function readAccounts() {
  const [results, webIndex] = await Promise.all([
    Promise.all(Array.from({ length: MAX_LOGINS }, (_, index) => readLogin(String(index)))),
    webSessionIndex(),
  ]);
  const list = [];
  const seen = new Set();
  for (const { account } of results) {
    if (!account) continue;
    const key = account.email || `${account.name}|${account.channels.map((channel) => channel.id).join(',')}`;
    if (seen.has(key)) continue;
    seen.add(key);
    list.push(account);
  }
  return { list, webIndex };
}

async function accounts(refresh) {
  if (!refresh && cache && Date.now() - cache.at < ACCOUNTS_TTL_MS) return cache;
  reading ??= readAccounts()
    .then((read) => {
      cache = { ...read, at: Date.now() };
      return read;
    })
    .finally(() => {
      reading = null;
    });
  return reading;
}

function chooseChannel({ list, webIndex }, selectedId) {
  const all = list.flatMap((account) => account.channels);
  const web = list.find((account) => account.authUser === webIndex) || list[0];
  return (
    all.find((channel) => channel.id === selectedId) ||
    (web && web.channels.find((channel) => channel.selectedOnWeb)) ||
    (web && web.channels[0]) ||
    null
  );
}

async function authState(refresh = false) {
  const prefs = preferences().get();
  const secret = await signingSecret();
  const browserSignedIn = secret !== null;
  if (!browserSignedIn || !prefs.connected) {
    return { browserSignedIn, connected: !!prefs.connected, signedIn: false, accounts: [], active: null, problem: null };
  }
  try {
    const read = await accounts(refresh);
    const active = chooseChannel(read, prefs.selectedChannelId);
    return {
      browserSignedIn,
      connected: true,
      signedIn: active !== null,
      problem: active ? null : 'No signed-in Google account could be read',
      accounts: read.list.map((account) => ({ ...account, channels: account.channels.map(publicChannel) })),
      active: active ? { ...publicChannel(active), authUser: active.authUser } : null,
    };
  } catch (error) {
    return {
      browserSignedIn,
      connected: true,
      signedIn: false,
      accounts: [],
      active: null,
      problem: error instanceof Error ? error.message : String(error),
    };
  }
}

async function activeIdentity() {
  const prefs = preferences().get();
  if (!prefs.connected) return null;
  if ((await signingSecret()) === null) return null;
  const active = chooseChannel(await accounts(false), prefs.selectedChannelId);
  return active ? { authUser: active.authUser, pageId: active.pageId } : null;
}

async function selectChannel(channelId) {
  const { list } = await accounts(false);
  if (!list.some((account) => account.channels.some((channel) => channel.id === channelId))) {
    throw new Error(`No channel ${channelId} in this session`);
  }
  preferences().update({ selectedChannelId: channelId });
  return authState();
}

async function setConnected(connected) {
  preferences().update({ connected: !!connected });
  if (!connected) cache = null;
  return authState(!!connected);
}

async function ytFetch(request) {
  if (!request || typeof request.url !== 'string') {
    throw Object.assign(new Error('yt.fetch needs a URL'), { code: 'protocol' });
  }
  if (request.auth) {
    const stats = STATS.test(request.url) && (request.method || 'GET') === 'GET';
    if (!stats && !SIGNED_ALLOWED.some((pattern) => pattern.test(request.url))) throw forbidden(request.url);
    const identity = await activeIdentity();
    if (!identity) throw new SignedOutError();
    const headers = {...(request.headers || {})} ;
    for (const key of Object.keys(headers)) {
      if (IDENTITY_HEADERS.includes(key.toLowerCase())) delete headers[key];
    }
    const body =
      request.body === undefined
        ? undefined
        : request.bodyEncoding === 'base64'
          ? Buffer.from(request.body, 'base64')
          : request.body;
    const response = await signedRequest(
      request.url,
      { method: request.method || 'GET', headers, body },
      identity,
      stats ? MUSIC_ORIGIN : undefined,
    );
    return toBridgeResponse(response);
  }

  if (!ANONYMOUS_ALLOWED.some((pattern) => pattern.test(request.url))) throw forbidden(request.url);
  const body =
    request.body === undefined
      ? undefined
      : request.bodyEncoding === 'base64'
        ? Buffer.from(request.body, 'base64')
        : request.body;
  const response = await nodeRequest({
    url: request.url,
    method: request.method || 'GET',
    headers: request.headers || {},
    body,
    timeoutMs: REQUEST_TIMEOUT_MS,
  });
  return toBridgeResponse(response);
}

// ---- Signing in without the extension -----------------------------------------

let loginWindow = null;

/**
 * Opens Google's own sign-in in a small window. Once YouTube's session cookie
 * exists the account is read and the window closes; the user can close it
 * themselves to cancel.
 */
async function signIn(parent, logger) {
  if (loginWindow && !loginWindow.isDestroyed()) {
    loginWindow.focus();
    return authState(false);
  }

  const result = await new Promise((resolve) => {
    let settled = false;
    let timer = null;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearInterval(timer);
      resolve(value);
    };

    loginWindow = new BrowserWindow({
      width: 520,
      height: 720,
      parent: parent && !parent.isDestroyed() ? parent : undefined,
      modal: false,
      show: true,
      title: 'Sign in to YouTube Music',
      autoHideMenuBar: true,
      backgroundColor: '#0e0f12',
      webPreferences: {
        // Set before the first request, unlike a post-creation setUserAgent,
        // so Google's very first check already sees Chrome.
        userAgent: CHROME_UA,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools: false,
      },
    });
    loginWindow.webContents.setWindowOpenHandler(({ url }) => {
      if (/^https:/i.test(url)) loginWindow.loadURL(url).catch(() => undefined);
      return { action: 'deny' };
    });
    loginWindow.on('closed', () => {
      loginWindow = null;
      finish('closed');
    });

    loginWindow
      .loadURL(
        'https://accounts.google.com/ServiceLogin?service=youtube&uilel=3&continue=https%3A%2F%2Fmusic.youtube.com%2F',
      )
      .catch((error) => logger?.warn('Could not open the sign-in page:', error));

    timer = setInterval(async () => {
      if (!loginWindow || loginWindow.isDestroyed()) return;
      const secret = await signingSecret();
      if (secret) {
        loginWindow.close();
        finish('signed-in');
      }
    }, 1_500);

    setTimeout(() => finish('timeout'), 5 * 60_000);
  });

  if (result === 'signed-in') {
    cache = null;
    logger?.info('YouTube Music sign-in completed.');
  }
  return authState(true);
}

async function signOut() {
  const to = session.defaultSession;
  for (const domain of ['.youtube.com', '.google.com', '.music.youtube.com', 'music.youtube.com']) {
    const cookies = await to.cookies.get({ domain }).catch(() => []);
    await Promise.all(
      cookies.map((cookie) => {
        const url = `https://${cookie.domain.replace(/^\./, '')}${cookie.path || '/'}`;
        return to.cookies.remove(url, cookie.name).catch(() => undefined);
      }),
    );
  }
  preferences().update({ selectedChannelId: null, connected: true });
  cache = null;
  return authState(true);
}

module.exports = {
  authState,
  signIn,
  signOut,
  ytFetch,
  selectChannel,
  setConnected,
};
