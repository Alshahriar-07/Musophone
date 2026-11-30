'use strict';

const net = require('node:net');
const path = require('node:path');
const { app } = require('electron');
const { createStore } = require('./store.cjs');

/**
 * Discord Rich Presence, natively.
 *
 * The browser extension had to open Discord's user-token gateway (which
 * Discord's terms do not allow). On Windows the desktop Discord client exposes
 * its local RPC pipe, so the app publishes through that instead: no account,
 * no token, no network. If Discord is not running the feature simply reports
 * itself unavailable.
 */

const CLIENT_ID = '1543679166967193620';
const PROJECT_URL = 'https://github.com/Alshahriar-07/Musophone';
const DEFAULT_BUTTON_1 = 'Listen on YouTube Music';
const DEFAULT_BUTTON_2 = 'Visit MusoPhone';
const ACTIVITY_TYPES = { playing: 0, listening: 2, watching: 3, competing: 5 };
const RECONNECT_MS = 15_000;

let store = null;
function preferences() {
  store ??= createStore(path.join(app.getPath('userData'), 'discord.json'), { enabled: false });
  return store;
}

const state = {
  available: true,
  connected: false,
  enabled: false,
  user: null,
  gateway: 'off',
  problem: null,
};

let socket = null;
let buffer = Buffer.alloc(0);
let connectPromise = null;
let lastActivity = null;
let reconnectTimer = null;
let broadcast = () => {};
let attached = false;

function snapshot() {
  return {
    available: true,
    connected: state.connected,
    enabled: state.enabled,
    user: state.user,
    gateway: state.gateway,
    problem: state.problem,
  };
}

function publish() {
  try {
    broadcast(snapshot());
  } catch {
    /* a listener that throws must not break the presence */
  }
}

function frame(op, payload) {
  const body = Buffer.from(JSON.stringify(payload), 'utf8');
  const header = Buffer.alloc(8);
  header.writeInt32LE(op, 0);
  header.writeInt32LE(body.length, 4);
  return Buffer.concat([header, body]);
}

function send(op, payload) {
  if (!socket || socket.destroyed) return false;
  try {
    socket.write(frame(op, payload));
    return true;
  } catch {
    return false;
  }
}

function setActivity(activity) {
  if (!socket || socket.destroyed) return;
  send(1, {
    cmd: 'SET_ACTIVITY',
    args: { pid: process.pid, activity },
    nonce: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
  });
}

function onFrame(op, payload) {
  if (op === 3) {
    // Discord's ping; answer with a pong carrying the same payload.
    send(4, payload);
    return;
  }
  if (op === 1 && payload && payload.cmd === 'DISPATCH' && payload.evt === 'READY') {
    const user = payload.data && payload.data.user;
    state.connected = true;
    state.gateway = 'ready';
    state.problem = null;
    state.user = user
      ? {
          name: user.global_name || user.username || 'Discord',
          username: user.username || 'discord',
          avatarUrl: user.avatar
            ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png`
            : null,
        }
      : { name: 'Discord', username: 'discord', avatarUrl: null };
    publish();
    if (lastActivity) setActivity(lastActivity);
  }
  if (op === 2 && payload && payload.evt === 'ERROR') {
    state.problem = (payload.data && payload.data.message) || 'Discord refused the activity';
    publish();
  }
}

function readFrames() {
  while (buffer.length >= 8) {
    const op = buffer.readInt32LE(0);
    const length = buffer.readInt32LE(4);
    if (length < 0 || length > 8 * 1024 * 1024) {
      buffer = Buffer.alloc(0);
      return;
    }
    if (buffer.length < 8 + length) return;
    const body = buffer.subarray(8, 8 + length).toString('utf8');
    buffer = buffer.subarray(8 + length);
    try {
      onFrame(op, JSON.parse(body));
    } catch {
      /* an unreadable frame is skipped, the socket stays up */
    }
  }
}

function tryPipe(index) {
  return new Promise((resolve) => {
    const pipe = `\\\\.\\pipe\\discord-ipc-${index}`;
    const candidate = net.createConnection(pipe);
    let settled = false;
    const done = (connected) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (!connected) {
        candidate.destroy();
        resolve(false);
        return;
      }
      socket = candidate;
      buffer = Buffer.alloc(0);
      candidate.on('data', (chunk) => {
        buffer = Buffer.concat([buffer, chunk]);
        readFrames();
      });
      candidate.on('error', () => drop('The Discord connection failed'));
      candidate.on('close', () => drop('Discord closed the connection'));
      send(0, { v: 1, client_id: CLIENT_ID });
      resolve(true);
    };
    const timer = setTimeout(() => done(false), 700);
    candidate.once('connect', () => done(true));
    candidate.once('error', () => done(false));
  });
}

function drop(reason) {
  const wasConnected = state.connected;
  if (socket) {
    socket.removeAllListeners();
    socket.destroy();
    socket = null;
  }
  state.connected = false;
  state.gateway = 'off';
  state.user = null;
  if (wasConnected) state.problem = reason;
  publish();
  scheduleReconnect();
}

function scheduleReconnect() {
  if (!state.enabled || reconnectTimer) return;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    if (state.enabled && !socket) void connect();
  }, RECONNECT_MS);
  reconnectTimer.unref?.();
}

async function connect() {
  if (socket && !socket.destroyed) return snapshot();
  if (connectPromise) return connectPromise;
  state.gateway = 'connecting';
  state.problem = null;
  publish();
  connectPromise = (async () => {
    const results = await Promise.all(Array.from({ length: 10 }, (_, index) => tryPipe(index)));
    if (!results.some(Boolean)) {
      state.connected = false;
      state.gateway = 'error';
      state.problem = 'Discord is not running on this PC.';
      publish();
      scheduleReconnect();
      return snapshot();
    }
    // Discord answers the handshake asynchronously; give it a moment to say
    // who is signed in before reporting the connection.
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (!state.connected && socket) {
      state.connected = true;
      state.gateway = 'ready';
      state.user = state.user || { name: 'Discord', username: 'discord', avatarUrl: null };
      publish();
    }
    return snapshot();
  })().finally(() => {
    connectPromise = null;
  });
  return connectPromise;
}

function disconnect() {
  clearTimeout(reconnectTimer);
  reconnectTimer = null;
  if (socket) {
    setActivity(null);
    socket.removeAllListeners();
    socket.destroy();
    socket = null;
  }
  state.connected = false;
  state.gateway = 'off';
  state.user = null;
  state.problem = null;
  publish();
  return snapshot();
}

function resolveVariables(text, track) {
  return String(text || '')
    .replaceAll('{song_name}', track.title || '')
    .replaceAll('{artist_name}', track.artist || '')
    .replaceAll('{album_name}', track.album || '');
}

function buildActivity(track, options = {}) {
  const rate = track.playbackRate > 0 ? track.playbackRate : 1;
  const now = Date.now();
  const watchUrl = track.videoId ? `https://music.youtube.com/watch?v=${track.videoId}` : PROJECT_URL;
  const buttons = [];
  if (options.button1Visible !== false) {
    buttons.push({
      label: resolveVariables(options.button1Text || DEFAULT_BUTTON_1, track),
      url: watchUrl,
    });
  }
  if (options.button2Visible !== false) {
    buttons.push({ label: resolveVariables(options.button2Text || DEFAULT_BUTTON_2, track), url: PROJECT_URL });
  }
  const artwork = typeof track.artworkUrl === 'string' && track.artworkUrl.startsWith('http') ? track.artworkUrl : null;

  return {
    name: (options.activityName || 'MusoPhone').trim() || 'MusoPhone',
    type: ACTIVITY_TYPES[options.activityType] ?? 2,
    details: rate !== 1 ? `${track.title} [${rate.toFixed(2)}x]` : track.title || 'Listening',
    state: track.artist || 'MusoPhone',
    timestamps: {
      start: Math.round(now - (track.positionMs || 0) / rate),
      end: Math.round(now + Math.max(0, (track.durationMs || 0) - (track.positionMs || 0)) / rate),
    },
    assets: artwork ? { large_image: artwork, large_text: track.album || track.title || 'MusoPhone' } : undefined,
    buttons: buttons.slice(0, 2),
    instance: false,
  };
}

async function setPresence(track, options) {
  if (!state.enabled) return;
  if (!track) {
    lastActivity = null;
    setActivity(null);
    return;
  }
  lastActivity = buildActivity(track, options);
  if (!socket || !state.connected) {
    void connect();
    return;
  }
  setActivity(lastActivity);
}

async function setEnabled(enabled) {
  preferences().update({ enabled: !!enabled });
  state.enabled = !!enabled;
  if (!state.enabled) return disconnect();
  await connect();
  return snapshot();
}

function attachBroadcast(listener) {
  broadcast = typeof listener === 'function' ? listener : () => {};
  if (attached) return;
  attached = true;
  state.enabled = !!preferences().get().enabled;
  if (state.enabled) {
    void connect();
  } else {
    // Discover Discord in the background so "Connect" is instant, without
    // keeping a socket open when the user has the feature off.
    void connect().then(() => {
      if (!state.enabled) disconnect();
    });
  }
}

module.exports = {
  attachBroadcast,
  state: snapshot,
  connect,
  disconnect,
  setEnabled,
  setPresence,
};
