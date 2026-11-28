'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fsapi', {
  boot: () => ipcRenderer.invoke('fs:boot'),
  setSettings: (patch) => ipcRenderer.invoke('fs:set-settings', patch),
  gpu: () => ipcRenderer.invoke('fs:gpu'),
  system: () => ipcRenderer.invoke('fs:system'),
  restart: () => ipcRenderer.invoke('fs:restart'),
  setFullscreen: (on) => ipcRenderer.invoke('fs:set-fullscreen', on),
  gameOpen: (open) => ipcRenderer.invoke('fs:game-open', open),
  saveGame: (id, data) => ipcRenderer.invoke('fs:save-game', id, data),
  addGame: () => ipcRenderer.invoke('fs:add-game'),
  award: (id, ach) => ipcRenderer.invoke('fs:award', id, ach),
  played: (id, ms) => ipcRenderer.invoke('fs:played', id, ms),
  apps: () => ipcRenderer.invoke('fs:apps'),
  locateApp: () => ipcRenderer.invoke('fs:locate-app'),
  launchApp: (id) => ipcRenderer.invoke('fs:launch-app', id),
  openWebsite: (id) => ipcRenderer.invoke('fs:open-website', id),
  quit: () => ipcRenderer.invoke('fs:quit'),
  onExitGame: (cb) => ipcRenderer.on('fs:exit-game', () => cb()),
  onHome: (cb) => ipcRenderer.on('fs:home', () => cb()),
  onFullscreen: (cb) => ipcRenderer.on('fs:fullscreen', (_e, on) => cb(on)),
});
