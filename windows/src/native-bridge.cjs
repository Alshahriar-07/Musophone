'use strict';

const { app } = require('electron');
const youtube = require('./native/youtube.cjs');
const spotify = require('./native/spotify.cjs');
const discord = require('./native/discord.cjs');
const lyrics = require('./native/lyrics.cjs');

/**
 * The native answer to the companion extension: the same `bitchord-bridge`
 * protocol, the same result shapes, served from the main process. The renderer
 * cannot tell the difference beyond the "Desktop Engine" label the web app
 * already shows.
 */

const PROTOCOL = 1;

/** What this engine can do, in the extension's own capability vocabulary. */
const CAPABILITIES = ['yt', 'yt.auth', 'yt.stats', 'addon', 'lyrics', 'spotify', 'discord'];

class BridgeError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'BridgeError';
    this.code = code;
  }
}

function fail(error) {
  const code =
    error && typeof error.code === 'string' && ['unsupported', 'forbidden', 'protocol', 'network', 'unauthenticated', 'permission', 'internal'].includes(error.code)
      ? error.code
      : 'internal';
  return new BridgeError(code, error instanceof Error ? error.message : String(error));
}

function requireString(params, key, method) {
  const value = params && params[key];
  if (typeof value !== 'string' || !value) throw new BridgeError('protocol', `${method} needs a ${key}`);
  return value;
}

function offsetOf(params) {
  const value = Number(params && params.offset);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0;
}

const handlers = {
  async ping() {
    return {
      version: app.getVersion(),
      protocol: PROTOCOL,
      browser: 'chromium',
      capabilities: CAPABILITIES,
    };
  },

  'yt.fetch': (params) => youtube.ytFetch(params),
  'yt.authState': (params) => youtube.authState(!!(params && params.refresh)),
  'yt.selectChannel': async (params, ctx) => {
    const state = await youtube.selectChannel(requireString(params, 'channelId', 'yt.selectChannel'));
    ctx.emit?.({ event: 'yt.authState', data: state });
    return state;
  },
  'yt.setConnected': async (params, ctx) => {
    const state = await youtube.setConnected(!!(params && params.connected));
    ctx.emit?.({ event: 'yt.authState', data: state });
    return state;
  },

  'lyrics.fetch': (params) => lyrics.fetchUrl(params),
  'addon.fetch': (params) => lyrics.fetchUrl(params),
  'lyrics.permissions': (params) => lyrics.permissions(params && params.origins),
  'lyrics.requestPermissions': (params, ctx) => lyrics.requestPermissions(params && params.origins, ctx.getParentWindow()),

  'spotify.authState': () => spotify.authState(),
  'spotify.setConnected': async (params, ctx) => {
    const state = await spotify.setConnected(!!(params && params.connected));
    ctx.emit?.({ event: 'spotify.authState', data: state });
    return state;
  },
  'spotify.signIn': async (params, ctx) => {
    const state = await spotify.signIn(ctx.getParentWindow(), ctx.logger);
    ctx.emit?.({ event: 'spotify.authState', data: state });
    return state;
  },
  'spotify.playlists': (params) => spotify.playlists(offsetOf(params)),
  'spotify.tracks': (params) =>
    spotify.tracks(requireString(params, 'playlistId', 'spotify.tracks'), offsetOf(params)),
  'spotify.playlist': (params) => spotify.playlistInfo(requireString(params, 'playlistId', 'spotify.playlist')),
  'spotify.searchTracks': (params) => spotify.searchTracks(requireString(params, 'query', 'spotify.searchTracks')),
  'spotify.canvas': (params) => spotify.canvas(requireString(params, 'trackId', 'spotify.canvas')),

  'discord.state': () => discord.state(),
  'discord.connect': () => discord.connect(),
  'discord.disconnect': () => discord.disconnect(),
  'discord.setEnabled': (params) => discord.setEnabled(!!(params && params.enabled)),
  'discord.presence': async (params) => {
    await discord.setPresence(params && params.track, params && params.options);
    return {};
  },
};

/**
 * Every method the page may call. Nothing is dynamic: an unknown name is
 * refused rather than guessed at.
 */
async function handleBridgeCall(method, params, ctx = {}) {
  if (typeof method !== 'string' || !method) throw new BridgeError('protocol', 'The bridge call has no method');
  const handler = Object.prototype.hasOwnProperty.call(handlers, method) ? handlers[method] : null;
  if (!handler) throw new BridgeError('unsupported', `MusoPhone Desktop does not serve ${method}`);
  if (params !== undefined && params !== null && typeof params !== 'object') {
    throw new BridgeError('protocol', 'Bridge parameters must be an object');
  }
  try {
    return await handler(params || {}, ctx);
  } catch (error) {
    throw fail(error);
  }
}

module.exports = { handleBridgeCall, BridgeError, CAPABILITIES, PROTOCOL };
