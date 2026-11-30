'use strict';

const path = require('node:path');
const { BrowserWindow } = require('electron');

/** The MusoPhone-styled update dialog: a small, frameless child of the app. */
function createUpdateWindowManager({ getParentWindow, logger }) {
  let window = null;

  function show() {
    if (window && !window.isDestroyed()) {
      window.show();
      window.focus();
      return window;
    }
    const parent = getParentWindow();
    window = new BrowserWindow({
      width: 560,
      height: 620,
      minWidth: 480,
      minHeight: 460,
      show: false,
      frame: false,
      resizable: true,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      backgroundColor: '#121212',
      icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
      title: 'MusoPhone Update',
      parent: parent && !parent.isDestroyed() ? parent : undefined,
      webPreferences: {
        preload: path.join(__dirname, 'update-preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        devTools: false,
      },
    });

    window.loadFile(path.join(__dirname, 'update.html')).catch((error) => logger?.error('Update window failed:', error));
    window.once('ready-to-show', () => window.show());
    window.on('closed', () => {
      window = null;
    });
    return window;
  }

  return {
    show,
    close() {
      if (window && !window.isDestroyed()) window.close();
    },
    isOpen: () => !!window && !window.isDestroyed(),
    send(state) {
      if (!window || window.isDestroyed()) return;
      window.webContents.send('updates:state', state);
    },
    getWindow: () => window,
  };
}

module.exports = { createUpdateWindowManager };
