import defaultCharacters from '../../data/characters.default.json';
import defaultSettings from '../../data/settings.default.json';
import type {
  CharactersData,
  ChatMessage,
  GameSettings,
  LocalModelStatus,
  ManorBridgeAPI
} from '../types/game';

declare global {
  interface Window {
    manorAPI?: ManorBridgeAPI;
  }
}

const fallbackBridge: ManorBridgeAPI = {
  getSettings: async () => defaultSettings as GameSettings,
  saveSettings: async (next) => next,
  resetAllSettings: async () => ({
    settings: defaultSettings as GameSettings,
    characters: defaultCharacters as CharactersData
  }),
  getCharacters: async () => defaultCharacters as CharactersData,
  saveCharacters: async (next) => next,
  resetGirlProfile: async () => defaultCharacters as CharactersData,
  getGirlMemory: async (): Promise<ChatMessage[]> => [],
  getAllMemoryCounts: async () => ({}),
  clearGirlMemory: async () => {},
  fetchApiModels: async () => ({
    ok: false,
    models: [],
    error: '请在桌面客户端运行以拉取模型列表。'
  }),
  sendChat: async () => ({
    ok: true,
    reply: '（浏览器预览模式：请在桌面应用中体验完整 AI 对话与记忆存档～）',
    engineLabel: '预览模式'
  }),
  getLocalModelStatus: async (): Promise<LocalModelStatus> => ({
    state: 'missing',
    modelPath: '',
    fileName: 'qwen2.5-0.5b-instruct-q4_k_m.gguf',
    sizeBytes: 0,
    downloadProgress: 0,
    backendInfo: 'Browser preview'
  }),
  warmupLocalModel: async () => fallbackBridge.getLocalModelStatus(),
  downloadLocalModel: async () => fallbackBridge.getLocalModelStatus(),
  selectCustomGgufFile: async () => null,
  openUserDataFolder: async () => {},
  onLocalModelProgress: () => () => {}
};

export const manorBridge: ManorBridgeAPI =
  typeof window !== 'undefined' && window.manorAPI ? window.manorAPI : fallbackBridge;
