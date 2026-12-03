'use strict';

const path = require('node:path');
const fs = require('node:fs');
const { app, BrowserWindow, Menu, dialog, screen, session, shell, crashReporter } = require('electron');

const { createLogger } = require('./logger.cjs');
const { APP_ORIGIN, APP_INDEX_URL, registerAppProtocol, registerAppSchemes } = require('./app-protocol.cjs');
const { registerIpc } = require('./ipc.cjs');
const { createUpdater } = require('./updater.cjs');
const { createUpdateWindowManager } = require('./update-window.cjs');

// ---- Identity and process-level safety -----------------------------------------

app.setAppUserModelId('com.musophone.desktop');
app.setName('MusoPhone');

// Google and YouTube refuse embedded browsers that identify themselves with an
// `Electron/x` token, so the whole app presents the Chromium version it really
// runs on. The mini player and the sign-in window load from file:// too; a
// consistent UA keeps Google on the normal sign-in page instead of its
// "this browser or app may not be secure" roadblock.
app.userAgentFallback = `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`;

// A single instance owns the window, the tray-less mini player and the updater.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  start();
}

function start() {
  const isDev = !app.isPackaged;
  const webRoot = isDev
    ? path.resolve(__dirname, '..', '..', 'web', 'app', 'dist')
    : path.join(__dirname, '..', 'web-dist');
  const errorPage = path.join(__dirname, 'error.html');
  const preloadPath = path.join(__dirname, 'preload.cjs');
  const miniPreloadPath = path.join(__dirname, 'mini-player-preload.cjs');

  let mainWindow = null;
  let miniPlayerWindow = null;
  let quitting = false;
  let updater = null;
  let updateWindow = null;
  let logger = null;
  let lastPlayerState = null;
  let lastPlayerLyrics = null;

  registerAppSchemes(require('electron').protocol);

  const windowStatePath = () => path.join(app.getPath('userData'), 'window-state.json');

  function readWindowState() {
    try {
      return JSON.parse(fs.readFileSync(windowStatePath(), 'utf8'));
    } catch {
      return { width: 1280, height: 800, maximized: false };
    }
  }

  /** A saved position is only reused when it is still on a connected display. */
  function boundsOnScreen(state) {
    if (typeof state.x !== 'number' || typeof state.y !== 'number') return null;
    const width = Number(state.width) || 1280;
    const height = Number(state.height) || 800;
    const visible = screen.getAllDisplays().some(({ workArea: area }) => {
      const overlapX = Math.min(state.x + width, area.x + area.width) - Math.max(state.x, area.x);
      const overlapY = Math.min(state.y + height, area.y + area.height) - Math.max(state.y, area.y);
      return overlapX > 120 && overlapY > 120;
    });
    return visible ? { x: state.x, y: state.y, width, height } : null;
  }

  function saveWindowState() {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    try {
      const bounds = mainWindow.isMaximized() ? mainWindow.getNormalBounds() : mainWindow.getBounds();
      fs.mkdirSync(path.dirname(windowStatePath()), { recursive: true });
      fs.writeFileSync(
        windowStatePath(),
        JSON.stringify({ ...bounds, maximized: mainWindow.isMaximized() }),
        'utf8',
      );
    } catch (error) {
      logger?.warn('Could not save the window state:', error);
    }
  }

  function showStartupError(reason) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    const query = `?reason=${encodeURIComponent(reason)}&version=${encodeURIComponent(app.getVersion())}`;
    mainWindow.loadURL(`${APP_ORIGIN}/__musophone/error.html${query}`).catch((error) => {
      logger?.error('Could not even show the error page:', error);
      if (!mainWindow.isVisible()) mainWindow.show();
    });
    if (!mainWindow.isVisible()) mainWindow.show();
  }

  function isAppUrl(target) {
    return typeof target === 'string' && (target === APP_ORIGIN || target.startsWith(`${APP_ORIGIN}/`));
  }

  function openExternal(target) {
    if (/^https?:\/\//i.test(target)) shell.openExternal(target).catch(() => undefined);
  }

  function wireWindowGuards(win, label) {
    win.webContents.setWindowOpenHandler(({ url }) => {
      openExternal(url);
      return { action: 'deny' };
    });
    win.webContents.on('will-navigate', (event, url) => {
      if (isAppUrl(url)) return;
      event.preventDefault();
      openExternal(url);
    });
    win.webContents.on('will-redirect', (event, url) => {
      if (isAppUrl(url)) return;
      event.preventDefault();
      openExternal(url);
    });
    win.webContents.on('render-process-gone', (_event, details) => {
      logger?.error(`[${label}] renderer gone:`, details);
      if (label !== 'main' || quitting || !mainWindow || mainWindow.isDestroyed()) return;
      dialog
        .showMessageBox(mainWindow, {
          type: 'error',
          title: 'MusoPhone stopped responding',
          message: 'The MusoPhone window stopped unexpectedly.',
          detail: 'Reloading usually fixes this. Your saved settings and downloads are untouched.',
          buttons: ['Reload', 'Close'],
          defaultId: 0,
          cancelId: 1,
        })
        .then(({ response }) => {
          if (response === 0 && mainWindow && !mainWindow.isDestroyed()) mainWindow.reload();
        })
        .catch(() => undefined);
    });
    win.webContents.on('did-fail-load', (_event, code, description, validatedUrl, isMainFrame) => {
      if (!isMainFrame) return;
      // -3 is ERR_ABORTED, which a superseded navigation reports as well.
      if (code === -3) return;
      logger?.error(`[${label}] failed to load ${validatedUrl} (${code} ${description})`);
      if (label === 'main') showStartupError(description || `Error ${code}`);
    });
    win.webContents.on('console-message', (_event, level, message, line, sourceId) => {
      if (level >= 2) logger?.warn(`[${label}] ${message} (${sourceId}:${line})`);
      else logger?.debug(`[${label}] ${message}`);
    });
  }

  function createMainWindow() {
    const state = readWindowState();
    const bounds = boundsOnScreen(state) || {};

    mainWindow = new BrowserWindow({
      width: 1280,
      height: 800,
      ...bounds,
      minWidth: 960,
      minHeight: 620,
      show: false,
      backgroundColor: '#0e0f12',
      icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
      title: 'MusoPhone',
      autoHideMenuBar: true,
      titleBarStyle: 'default',
      webPreferences: {
        preload: preloadPath,
        additionalArguments: [`--musophone-version=${app.getVersion()}`],
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webviewTag: false,
        navigateOnDragDrop: false,
        spellcheck: false,
        // Audio and the mini player must keep updating while the window is
        // minimised, so Chromium's background timer throttling is off.
        backgroundThrottling: false,
        // The web player makes anonymous cross-origin requests straight to
        // YouTube and its CDN (the browser build relies on the companion
        // extension's header rules for the same thing). With no extension in
        // the desktop app, the renderer keeps its own origin checks relaxed;
        // navigation, window.open, permissions and remote content are locked
        // down separately above and below.
        webSecurity: false,
        allowRunningInsecureContent: false,
        devTools: isDev || process.argv.includes('--devtools'),
      },
    });

    if (state.maximized) mainWindow.maximize();

    mainWindow.once('ready-to-show', () => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.show();
    });

    // If the renderer never reaches first paint, do not leave an invisible
    // window running: show something the user can act on.
    const watchdog = setTimeout(() => {
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
        logger?.warn('The window did not reach first paint within 20s; showing it.');
        mainWindow.show();
      }
    }, 20_000);
    mainWindow.once('show', () => clearTimeout(watchdog));
    mainWindow.once('closed', () => clearTimeout(watchdog));

    mainWindow.on('close', () => {
      saveWindowState();
      updateWindow?.close();
    });
    mainWindow.on('resize', saveWindowState);
    mainWindow.on('move', saveWindowState);

    mainWindow.on('minimize', () => {
      if (!quitting && lastPlayerState && lastPlayerState.isPlaying && !updater?.isBusy()) showMiniPlayer();
    });
    mainWindow.on('restore', () => hideMiniPlayer());
    mainWindow.on('closed', () => {
      mainWindow = null;
    });

    wireWindowGuards(mainWindow, 'main');
    mainWindow.loadURL(APP_INDEX_URL).catch((error) => {
      // A navigation that another one superseded reports ERR_ABORTED; that is
      // not a broken bundle and must never replace the app with the error page.
      const message = error instanceof Error ? error.message : String(error);
      if (error?.code === 'ERR_ABORTED' || message.includes('ERR_ABORTED')) return;
      logger?.error('Could not load the MusoPhone bundle:', error);
      showStartupError(message);
    });

    return mainWindow;
  }

  // ---- Mini player ------------------------------------------------------------

  function createMiniPlayerWindow() {
    miniPlayerWindow = new BrowserWindow({
      width: 372,
      height: 208,
      frame: false,
      transparent: true,
      resizable: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      show: false,
      hasShadow: true,
      backgroundColor: '#00000000',
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      webPreferences: {
        preload: miniPreloadPath,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools: false,
      },
    });
    miniPlayerWindow.loadFile(path.join(__dirname, 'mini-player.html'));
    wireWindowGuards(miniPlayerWindow, 'mini');
    miniPlayerWindow.on('close', (event) => {
      if (quitting) return;
      event.preventDefault();
      miniPlayerWindow.hide();
    });
    miniPlayerWindow.on('closed', () => {
      miniPlayerWindow = null;
    });
  }

  function showMiniPlayer() {
    if (quitting) return;
    if (!miniPlayerWindow || miniPlayerWindow.isDestroyed()) createMiniPlayerWindow();
    if (!miniPlayerWindow) return;
    if (lastPlayerState) miniPlayerWindow.webContents.send('player:sync', lastPlayerState);
    if (lastPlayerLyrics) miniPlayerWindow.webContents.send('player:lyrics', lastPlayerLyrics);
    const { workArea } = screen.getPrimaryDisplay();
    miniPlayerWindow.setPosition(
      Math.round(workArea.x + workArea.width - 388),
      Math.round(workArea.y + workArea.height - 224),
      false,
    );
    miniPlayerWindow.showInactive();
    miniPlayerWindow.setAlwaysOnTop(true, 'floating');
  }

  function hideMiniPlayer() {
    if (miniPlayerWindow && !miniPlayerWindow.isDestroyed()) miniPlayerWindow.hide();
  }

  function broadcast(channel, payload) {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) win.webContents.send(channel, payload);
    }
  }

  // ---- Lifecycle --------------------------------------------------------------

  app.on('second-instance', () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
    hideMiniPlayer();
  });

  app.on('before-quit', () => {
    quitting = true;
    saveWindowState();
    updater?.dispose();
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
  });

  app.on('activate', () => {
    if (!mainWindow) createMainWindow();
    else mainWindow.show();
  });

  app.whenReady().then(() => {
    const logsDir = path.join(app.getPath('userData'), 'logs');
    logger = createLogger(logsDir, 'main');
    logger.info(`MusoPhone ${app.getVersion()} starting (Electron ${process.versions.electron}, ${process.platform} ${process.arch})`);
    logger.info(`App bundle: ${webRoot}${fs.existsSync(path.join(webRoot, 'index.html')) ? '' : ' (MISSING index.html)'}`);

    crashReporter.start({ companyName: 'Eagox Studio', productName: 'MusoPhone', uploadToServer: false, compress: false });

    if (!fs.existsSync(path.join(webRoot, 'index.html'))) {
      logger.error(`The web build is missing from ${webRoot}. The packaged app is incomplete.`);
    }

    registerAppProtocol({ root: webRoot, errorPage, logger });
    Menu.setApplicationMenu(null);

    const ses = session.defaultSession;
    ses.setSpellCheckerEnabled(false);
    ses.setPermissionRequestHandler((_webContents, permission, callback) => {
      callback(permission === 'fullscreen');
    });
    ses.setPermissionCheckHandler((_webContents, permission) => permission === 'fullscreen');

    const discord = require('./native/discord.cjs');
    discord.attachBroadcast((state) => broadcast('bridge:event', { event: 'discord.state', data: state }));

    updateWindow = createUpdateWindowManager({ getParentWindow: () => mainWindow, logger });

    updater = createUpdater({
      logger,
      getParentWindow: () => mainWindow,
      onState: (state) => {
        broadcast('updates:state', state);
        updateWindow?.send(state);
      },
      openWindow: () => updateWindow?.show(),
      isPackaged: app.isPackaged,
      currentVersion: app.getVersion(),
      userDataDir: app.getPath('userData'),
      isPortable: !!process.env.PORTABLE_EXECUTABLE_DIR,
      openExternal,
    });

    registerIpc({
      app,
      logger,
      getMainWindow: () => mainWindow,
      getMiniPlayer: () => miniPlayerWindow,
      showMiniPlayer,
      hideMiniPlayer,
      setPlayerState: (state) => {
        lastPlayerState = state;
        if (miniPlayerWindow && !miniPlayerWindow.isDestroyed()) miniPlayerWindow.webContents.send('player:sync', state);
      },
      getPlayerState: () => lastPlayerState,
      setPlayerLyrics: (lyrics) => {
        lastPlayerLyrics = lyrics;
        if (miniPlayerWindow && !miniPlayerWindow.isDestroyed()) miniPlayerWindow.webContents.send('player:lyrics', lyrics);
      },
      getPlayerLyrics: () => lastPlayerLyrics,
      updater,
      updateWindow,
      broadcast,
      saveWindowState,
      openExternal,
    });

    createMainWindow();

    // Requirement: check on start, without holding up the first paint.
    setTimeout(() => {
      updater?.check({ manual: false }).catch((error) => logger.warn('Startup update check failed:', error));
    }, 8_000);

    process.on('uncaughtException', (error) => logger?.error('Uncaught exception:', error));
    process.on('unhandledRejection', (reason) => logger?.error('Unhandled rejection:', reason));
  }).catch((error) => {
    logger?.error('Startup failed:', error);
    dialog.showErrorBox('MusoPhone could not start', String(error));
    app.quit();
  });
}
