import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CharactersData, ChatMessage, GameSettings } from '../src/types/game.js';
import { fetchAvailableModels, sendApiChat } from './services/aiApiService.js';
import {
  chatLocal,
  downloadDefaultModel,
  getLocalModelStatus,
  warmupLocalModel
} from './services/localLlmService.js';
import { buildChatMessages } from './services/promptBuilder.js';
import {
  appendGirlMessages,
  clearGirlMemory,
  getAllMemoryCounts,
  getCharacters,
  getGirlMemory,
  getManorLayout,
  getSettings,
  getStoreDirectoryPath,
  resetAllSettingsAndCharacters,
  resetGirlProfile,
  saveCharacters,
  saveSettings
} from './services/storageService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 840,
    minWidth: 1080,
    minHeight: 680,
    title: '星屿大宅 · Starlight Manor',
    backgroundColor: '#2B211A',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL || (!app.isPackaged && process.argv.includes('--dev') ? 'http://localhost:5173' : '');
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    mainWindow.loadFile(path.resolve(__dirname, '..', 'dist', 'index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function registerIpc(): void {
  ipcMain.handle('settings:get', () => getSettings());
  ipcMain.handle('settings:save', (_e, next: GameSettings) => saveSettings(next));
  ipcMain.handle('settings:reset-all', () => resetAllSettingsAndCharacters());

  ipcMain.handle('characters:get', () => getCharacters());
  ipcMain.handle('characters:save', (_e, next: CharactersData) => saveCharacters(next));
  ipcMain.handle('characters:reset-girl', (_e, girlId: string) => resetGirlProfile(girlId));

  ipcMain.handle('memory:get', (_e, girlId: string) => getGirlMemory(girlId));
  ipcMain.handle('memory:counts', () => getAllMemoryCounts());
  ipcMain.handle('memory:clear', (_e, girlId: string) => clearGirlMemory(girlId));

  ipcMain.handle('ai:fetch-models', async (_e, { baseUrl, apiKey }: { baseUrl: string; apiKey: string }) => {
    return fetchAvailableModels(baseUrl, apiKey);
  });

  ipcMain.handle(
    'ai:chat',
    async (_e, { girlId, roomId, userText }: { girlId: string; roomId: string; userText: string }) => {
      const settings = getSettings();
      const characters = getCharacters();
      const layout = getManorLayout();

      const girl = characters.girls.find((g) => g.id === girlId);
      if (!girl) {
        return { ok: false, engineLabel: '未知', error: '未找到对应的角色档案。' };
      }

      const room = layout.rooms.find((r) => r.id === roomId);
      const history = getGirlMemory(girlId);
      const playerName = settings.playerName || characters.playerDefault.name || '惑格';

      let result;
      if (settings.aiMode === 'api') {
        const messages = buildChatMessages(
          girl,
          playerName,
          room,
          settings.timeOfDay,
          history,
          userText,
          14,
          false
        );
        result = await sendApiChat(settings.api, messages);
      } else {
        result = await chatLocal(
          girl,
          playerName,
          room,
          settings.timeOfDay,
          history,
          userText,
          settings.local
        );
      }

      if (result.ok && result.reply) {
        const now = Date.now();
        const toStore: ChatMessage[] = [
          {
            id: `u_${now}`,
            role: 'user',
            content: userText,
            timestamp: now
          },
          {
            id: `a_${now + 1}`,
            role: 'assistant',
            content: result.reply,
            timestamp: now + 1,
            engineLabel: result.engineLabel
          }
        ];
        appendGirlMessages(girlId, toStore);
      }

      return result;
    }
  );

  ipcMain.handle('local:status', () => {
    const settings = getSettings();
    return getLocalModelStatus(settings.local);
  });

  ipcMain.handle('local:warmup', async () => {
    const settings = getSettings();
    return warmupLocalModel(settings.local);
  });

  ipcMain.handle('local:download', async () => {
    const settings = getSettings();
    return downloadDefaultModel(settings.local, (status) => {
      mainWindow?.webContents.send('local:progress', status);
    });
  });

  ipcMain.handle('local:select-file', async () => {
    const res = await dialog.showOpenDialog({
      title: '选择本地 GGUF 模型文件',
      properties: ['openFile'],
      filters: [{ name: 'GGUF Model', extensions: ['gguf'] }]
    });
    if (res.canceled || res.filePaths.length === 0) return null;
    return res.filePaths[0];
  });

  ipcMain.handle('app:open-data-folder', async () => {
    await shell.openPath(getStoreDirectoryPath());
  });
}

app.whenReady().then(() => {
  registerIpc();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
