'use strict';

const path = require('node:path');
const { app, dialog } = require('electron');
const { nodeRequest, toBridgeResponse } = require('./http.cjs');
const { createStore } = require('./store.cjs');

/**
 * Lyric and add-on providers, natively.
 *
 * A browser page cannot set the headers some of these hosts need or read their
 * responses without CORS, which is why the extension proxied them. The main
 * process has neither limit; the extension's "optional host permissions" are
 * mirrored as a persisted allowlist so the Settings › Lyrics row still means
 * something. Hosts requestable from the page are granted by a native prompt.
 */

/** The providers the page says it cannot reach itself (lyrics/http.ts). */
const LYRIC_ORIGINS = [
  'https://mobileservice.kugou.com',
  'https://lyrics.kugou.com',
  'https://apic.musixmatch.com',
  'https://www.musixmatch.com',
  'https://genius.com',
  'https://music.apple.com',
  'https://amp-api.music.apple.com',
  'https://api.paxsenix.org',
  'https://lyrics-api.boidu.dev',
  'https://unison.boidu.dev',
];

/** Apple's hosts are also used for artist art, so the Settings row asks for them. */
const APPLE_ORIGINS = ['https://music.apple.com', 'https://amp-api.music.apple.com'];

const ALL_KNOWN = [...new Set([...LYRIC_ORIGINS, ...APPLE_ORIGINS])];

let store = null;
function grants() {
  store ??= createStore(path.join(app.getPath('userData'), 'lyrics-hosts.json'), { granted: [] });
  const saved = store.get();
  if (!Array.isArray(saved.granted) || saved.granted.length === 0) {
    // The providers are fixed and ship with the app, so they are granted when
    // the app is installed; anything else needs an explicit decision.
    store.update({ granted: LYRIC_ORIGINS.slice() });
  }
  return store.get().granted.filter((origin) => ALL_KNOWN.includes(origin));
}

function permissionError(host) {
  return Object.assign(new Error(`MusoPhone needs permission to reach ${host} for lyrics.`), { code: 'permission' });
}

function headersFor(url) {
  const origin = new URL(url).origin;
  const headers = {};
  if (origin === 'https://amp-api.music.apple.com') {
    headers.Origin = 'https://music.apple.com';
    headers.Referer = 'https://music.apple.com/';
  }
  if (origin.endsWith('musixmatch.com')) {
    // Musixmatch's web client and the signing key it carries.
    headers.Cookie = 'mxm_bab=AB';
  }
  return headers;
}

async function fetchUrl(request) {
  if (!request || typeof request.url !== 'string') {
    throw Object.assign(new Error('lyrics.fetch needs a URL'), { code: 'protocol' });
  }
  let url;
  try {
    url = new URL(request.url);
  } catch {
    throw Object.assign(new Error(`Invalid URL: ${request.url}`), { code: 'protocol' });
  }
  if (!ALL_KNOWN.includes(url.origin)) {
    throw Object.assign(new Error(`lyrics.fetch does not serve ${url.origin}`), { code: 'forbidden' });
  }
  if (!grants().includes(url.origin)) throw permissionError(url.host);

  const response = await nodeRequest({
    url: url.toString(),
    method: request.method || 'GET',
    headers: { Accept: 'application/json, text/plain, */*', ...headersFor(url), ...(request.headers || {}) },
    body: request.body,
    timeoutMs: 15_000,
  });
  return toBridgeResponse(response);
}

function permissions(origins) {
  const asked = Array.isArray(origins) ? origins.filter((origin) => ALL_KNOWN.includes(origin)) : [];
  const granted = grants();
  return { granted: asked.filter((origin) => granted.includes(origin)) };
}

async function requestPermissions(origins, parent) {
  const asked = Array.isArray(origins) ? origins.filter((origin) => ALL_KNOWN.includes(origin) && !grants().includes(origin)) : [];
  if (!asked.length) return {};

  const hosts = asked.map((origin) => new URL(origin).host).join('\n');
  const { response } = await dialog.showMessageBox(parent && !parent.isDestroyed() ? parent : undefined, {
    type: 'question',
    title: 'Allow lyric sources?',
    message: 'MusoPhone can fetch lyrics from these providers',
    detail: `${hosts}\n\nThey are only contacted when a song needs lyrics or artwork. Nothing else on this PC is touched.`,
    buttons: ['Allow', 'Not now'],
    defaultId: 0,
    cancelId: 1,
    noLink: true,
  });

  if (response === 0) {
    store.update({ granted: [...new Set([...grants(), ...asked])] });
  }
  return {};
}

module.exports = { fetchUrl, permissions, requestPermissions, LYRIC_ORIGINS, ALL_KNOWN };
