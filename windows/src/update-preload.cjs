'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('musophoneUpdate', {
  state: () => ipcRenderer.invoke('updates:state'),
  onState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('updates:state', listener);
    return () => ipcRenderer.removeListener('updates:state', listener);
  },
  check: () => ipcRenderer.invoke('updates:check', false),
  download: () => ipcRenderer.invoke('updates:download'),
  install: () => ipcRenderer.invoke('updates:install'),
  postpone: () => ipcRenderer.invoke('updates:postpone'),
  openNotes: () => ipcRenderer.invoke('updates:open-notes'),
  close: () => ipcRenderer.send('updates:close-window'),
});
