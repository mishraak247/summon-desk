'use strict';
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('summonDesk', {
  getState: () => ipcRenderer.invoke('state:get'),
  saveSettings: (settings) => ipcRenderer.invoke('settings:save', settings),
  setApiKey: (key) => ipcRenderer.invoke('key:set', key),
  clearApiKey: () => ipcRenderer.invoke('key:clear'),
  saveHistory: (history) => ipcRenderer.invoke('history:save', history),
  sendChat: (messages) => ipcRenderer.invoke('chat:send', messages),
  hideWindow: () => ipcRenderer.invoke('window:hide'),
});
