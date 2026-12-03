'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('miniPlayer', {
  onSync: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('player:sync', listener);
    return () => ipcRenderer.removeListener('player:sync', listener);
  },
  onLyrics: (callback) => {
    const listener = (_event, payload) => callback(payload);
    ipcRenderer.on('player:lyrics', listener);
    return () => ipcRenderer.removeListener('player:lyrics', listener);
  },
  action: (name) => ipcRenderer.send('mini:action', name),
});
