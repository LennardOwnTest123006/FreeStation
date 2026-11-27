'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fsapi', {
  boot: () => ipcRenderer.invoke('fs:boot'),
  setSettings: (patch) => ipcRenderer.invoke('fs:set-settings', patch),
  setFullscreen: (on) => ipcRenderer.invoke('fs:set-fullscreen', on),
  gameOpen: (open) => ipcRenderer.invoke('fs:game-open', open),
  saveGame: (id, data) => ipcRenderer.invoke('fs:save-game', id, data),
  addGame: () => ipcRenderer.invoke('fs:add-game'),
  quit: () => ipcRenderer.invoke('fs:quit'),
  onExitGame: (cb) => ipcRenderer.on('fs:exit-game', () => cb()),
  onFullscreen: (cb) => ipcRenderer.on('fs:fullscreen', (_e, on) => cb(on)),
});
