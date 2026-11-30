'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('miniPlayer', {
  onSync: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('player:sync', listener);
    return () => ipcRenderer.removeListener('player:sync', listener);
  },
  action: (name) => ipcRenderer.send('mini:action', name),
});
