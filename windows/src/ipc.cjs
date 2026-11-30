'use strict';

const { BrowserWindow, ipcMain } = require('electron');
const { APP_ORIGIN } = require('./app-protocol.cjs');
const { handleBridgeCall } = require('./native-bridge.cjs');
const youtube = require('./native/youtube.cjs');

/**
 * Every channel the renderer may use. The sender is checked on each call, so
 * a page loaded from anywhere but the bundled app cannot reach the bridge,
 * the updater or the native accounts.
 */

function createIpcRegistrar(ctx) {
  // The update dialog lives in the package (file://) rather than on the app
  // origin, so it is trusted by webContents identity, never by URL alone.
  const isUpdateWindow = (event) => {
    const window = ctx.updateWindow?.getWindow?.();
    return !!window && !window.isDestroyed() && window.webContents.id === event.sender.id;
  };

  const trusted = (event) => {
    if (isUpdateWindow(event)) return true;
    const frame = event.senderFrame;
    const url = frame && typeof frame.url === 'string' ? frame.url : '';
    return url === APP_ORIGIN || url.startsWith(`${APP_ORIGIN}/`);
  };

  const handle = (channel, listener) => {
    ipcMain.handle(channel, async (event, ...args) => {
      if (!trusted(event)) throw new Error('internal: Untrusted IPC sender');
      return listener(event, ...args);
    });
  };

  const on = (channel, listener) => {
    ipcMain.on(channel, (event, ...args) => {
      if (!trusted(event)) return;
      listener(event, ...args);
    });
  };

  const senderWindow = (event) => BrowserWindow.fromWebContents(event.sender);

  // ---- Bridge ---------------------------------------------------------------

  handle('desktop:bridge-call', (_event, method, params) =>
    handleBridgeCall(method, params, {
      logger: ctx.logger,
      getParentWindow: () => ctx.getMainWindow(),
      emit: (payload) => ctx.broadcast('bridge:event', payload),
    }),
  );

  // ---- Window chrome --------------------------------------------------------

  on('window:minimize', (event) => {
    const window = senderWindow(event);
    if (window && window === ctx.getMainWindow()) window.minimize();
  });

  on('window:maximize', (event) => {
    const window = senderWindow(event);
    if (!window || window !== ctx.getMainWindow()) return;
    if (window.isMaximized()) window.unmaximize();
    else window.maximize();
  });

  on('window:close', (event) => {
    const window = senderWindow(event);
    if (window && window === ctx.getMainWindow()) window.close();
  });

  handle('window:is-maximized', () => {
    const window = ctx.getMainWindow();
    return window && !window.isDestroyed() ? window.isMaximized() : false;
  });

  on('app:reload', (event) => {
    const window = senderWindow(event);
    if (window) window.reload();
  });

  handle('app:open-external', (_event, url) => {
    if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
      throw new Error('protocol: Only http(s) links can be opened');
    }
    ctx.openExternal?.(url);
    return true;
  });

  // ---- Mini player ----------------------------------------------------------

  on('mini:open', () => ctx.showMiniPlayer());
  on('mini:close', () => ctx.hideMiniPlayer());

  on('mini:action', (_event, action) => {
    const main = ctx.getMainWindow();
    if (action === 'restore') {
      ctx.hideMiniPlayer();
      if (!main) return;
      if (main.isMinimized()) main.restore();
      main.show();
      main.focus();
      return;
    }
    if (action === 'close') {
      ctx.hideMiniPlayer();
      return;
    }
    if (main && !main.isDestroyed()) main.webContents.send('player:action', action);
  });

  on('player:state', (event, state) => {
    if (senderWindow(event) !== ctx.getMainWindow()) return;
    if (!state || typeof state !== 'object') return;
    ctx.setPlayerState({
      title: typeof state.title === 'string' ? state.title : '',
      artist: typeof state.artist === 'string' ? state.artist : '',
      artwork: typeof state.artwork === 'string' ? state.artwork : '',
      duration: Number(state.duration) || 0,
      progress: Number(state.progress) || 0,
      isPlaying: state.isPlaying === true,
    });
  });

  // ---- Native accounts ------------------------------------------------------

  handle('accounts:yt-sign-in', async () => {
    const state = await youtube.signIn(ctx.getMainWindow(), ctx.logger);
    ctx.broadcast('bridge:event', { event: 'yt.authState', data: state });
    return state;
  });

  handle('accounts:yt-sign-out', async () => {
    const state = await youtube.signOut();
    ctx.broadcast('bridge:event', { event: 'yt.authState', data: state });
    return state;
  });

  // ---- Updates --------------------------------------------------------------

  handle('updates:state', () => ctx.updater.state());

  handle('updates:check', async (_event, manual) => {
    const manualCheck = manual !== false;
    if (manualCheck) ctx.updateWindow?.show();
    const state = await ctx.updater.check({ manual: manualCheck });
    ctx.updateWindow?.send(state);
    return state;
  });

  handle('updates:download', async () => {
    const state = await ctx.updater.download();
    ctx.updateWindow?.send(state);
    return state;
  });

  handle('updates:install', () => ctx.updater.install());

  handle('updates:postpone', () => {
    const state = ctx.updater.postpone();
    ctx.updateWindow?.close();
    return state;
  });

  handle('updates:open-notes', () => {
    ctx.updater.openNotes();
    return true;
  });

  on('updates:close-window', () => ctx.updateWindow?.close());
}

function registerIpc(ctx) {
  createIpcRegistrar(ctx);
}

module.exports = { registerIpc };
