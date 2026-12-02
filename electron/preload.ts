import { contextBridge, ipcRenderer } from 'electron';
import type { CharactersData, GameSettings, LocalModelStatus, ManorBridgeAPI } from '../src/types/game.js';

const api: ManorBridgeAPI = {
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (next: GameSettings) => ipcRenderer.invoke('settings:save', next),
  resetAllSettings: () => ipcRenderer.invoke('settings:reset-all'),
  getCharacters: () => ipcRenderer.invoke('characters:get'),
  saveCharacters: (next: CharactersData) => ipcRenderer.invoke('characters:save', next),
  resetGirlProfile: (girlId: string) => ipcRenderer.invoke('characters:reset-girl', girlId),
  getGirlMemory: (girlId: string) => ipcRenderer.invoke('memory:get', girlId),
  getAllMemoryCounts: () => ipcRenderer.invoke('memory:counts'),
  clearGirlMemory: (girlId: string) => ipcRenderer.invoke('memory:clear', girlId),
  fetchApiModels: (baseUrl: string, apiKey: string) =>
    ipcRenderer.invoke('ai:fetch-models', { baseUrl, apiKey }),
  sendChat: (payload) => ipcRenderer.invoke('ai:chat', payload),
  getLocalModelStatus: () => ipcRenderer.invoke('local:status'),
  warmupLocalModel: () => ipcRenderer.invoke('local:warmup'),
  downloadLocalModel: () => ipcRenderer.invoke('local:download'),
  selectCustomGgufFile: () => ipcRenderer.invoke('local:select-file'),
  openUserDataFolder: () => ipcRenderer.invoke('app:open-data-folder'),
  onLocalModelProgress: (cb: (status: LocalModelStatus) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, status: LocalModelStatus) => cb(status);
    ipcRenderer.on('local:progress', listener);
    return () => ipcRenderer.removeListener('local:progress', listener);
  }
};

contextBridge.exposeInMainWorld('manorAPI', api);
