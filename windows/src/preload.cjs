'use strict';

const { contextBridge, ipcRenderer } = require('electron');

/** The page ↔ native contract, byte-compatible with the browser extension relay. */
const BRIDGE_CHANNEL = 'bitchord-bridge';
const BRIDGE_PROTOCOL = 1;

const versionArg = process.argv.find((arg) => arg.startsWith('--musophone-version='));
const VERSION = versionArg ? versionArg.split('=').slice(1).join('=') : '0.0.0';

/**
 * Tells the page a bridge is present. The web player's handshake only trusts
 * an answer to its own `ping`, but this marker lets the extension diagnostics
 * and the desktop-aware UI know the native engine is there before that lands.
 */
function stamp() {
  try {
    const root = document.documentElement;
    if (!root) return;
    root.dataset.musophoneExtension = VERSION;
    root.dataset.musophoneExtensionId = 'musophone-desktop-native';
    root.dataset.musophoneDesktop = 'true';
  } catch {
    /* the document may not exist yet */
  }
}

function announce() {
  window.postMessage(
    {
      channel: BRIDGE_CHANNEL,
      direction: 'announce',
      version: VERSION,
      id: 'musophone-desktop-native',
      desktop: true,
    },
    '*',
  );
}

function sameOrigin(event) {
  // Only our own document may drive the native bridge: the whole app is one
  // local bundle on app://musophone.
  try {
    return !event.origin || event.origin === window.location.origin;
  } catch {
    return false;
  }
}

function isRequest(value) {
  return (
    !!value &&
    typeof value === 'object' &&
    value.channel === BRIDGE_CHANNEL &&
    value.direction === 'to-extension' &&
    typeof value.id === 'string' &&
    typeof value.method === 'string'
  );
}

function reply(id, payload) {
  window.postMessage(
    { channel: BRIDGE_CHANNEL, protocol: BRIDGE_PROTOCOL, direction: 'to-page', id, ...payload },
    '*',
  );
}

window.addEventListener('message', (event) => {
  if (!sameOrigin(event)) return;
  const data = event.data;
  if (!isRequest(data)) return;

  ipcRenderer
    .invoke('desktop:bridge-call', data.method, data.params ?? {})
    .then((result) => reply(data.id, { ok: true, result }))
    .catch((error) => {
      const raw = error && typeof error === 'object' ? error.message : String(error);
      // The main process encodes the bridge code in the message as `code: text`.
      const match = /^([a-z]+):\s*([\s\S]*)$/.exec(raw || '');
      const code = match && ['unsupported', 'forbidden', 'protocol', 'network', 'unauthenticated', 'permission', 'internal'].includes(match[1])
        ? match[1]
        : 'internal';
      reply(data.id, { ok: false, error: { code, message: match ? match[2] : raw } });
    });
});

// Pushes from the native side (auth changes, Discord state), in the shape the
// page's relay transport already understands.
ipcRenderer.on('bridge:event', (_event, payload) => {
  window.postMessage({ channel: BRIDGE_CHANNEL, direction: 'event', payload }, '*');
});

stamp();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', stamp, { once: true });
}
setTimeout(announce, 100);
window.addEventListener('load', announce, { once: true });

function invoke(channel, ...args) {
  return ipcRenderer.invoke(channel, ...args);
}

function send(channel, ...args) {
  ipcRenderer.send(channel, ...args);
}

function subscribe(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('musophoneDesktop', {
  isDesktop: true,
  platform: process.platform,
  version: VERSION,
  electron: process.versions.electron,
  chrome: process.versions.chrome,

  // Window chrome (kept for the existing shell code).
  minimize: () => send('window:minimize'),
  maximize: () => send('window:maximize'),
  close: () => send('window:close'),
  isMaximized: () => invoke('window:is-maximized'),
  reload: () => send('app:reload'),
  openExternal: (url) => invoke('app:open-external', url),

  // Mini player.
  openMiniPlayer: () => send('mini:open'),
  closeMiniPlayer: () => send('mini:close'),
  sendPlayerState: (state) => send('player:state', state),
  sendLyrics: (payload) => send('player:lyrics', payload),
  onPlayerAction: (callback) => subscribe('player:action', callback),
  onWindowStateChange: () => () => undefined,

  // Native accounts (YouTube Music sign-in without the extension).
  accounts: {
    signIn: () => invoke('accounts:yt-sign-in'),
    signOut: () => invoke('accounts:yt-sign-out'),
  },

  // Updates.
  updates: {
    state: () => invoke('updates:state'),
    check: () => invoke('updates:check', true),
    download: () => invoke('updates:download'),
    install: () => invoke('updates:install'),
    postpone: () => invoke('updates:postpone'),
    openNotes: () => invoke('updates:open-notes'),
    onChange: (callback) => subscribe('updates:state', callback),
  },

  // Direct access for code that prefers it over the message bridge.
  bridge: {
    call: (method, params) => invoke('desktop:bridge-call', method, params ?? {}),
    onEvent: (callback) => subscribe('bridge:event', callback),
  },
});
