export type AiMode = 'api' | 'local';
export type TimeOfDay = 'day' | 'dusk' | 'night';

export interface ApiSettings {
  baseUrl: string;
  apiKey: string;
  model: string;
  availableModels: string[];
  temperature: number;
  maxTokens: number;
}

export interface LocalSettings {
  modelFileName: string;
  customModelPath: string;
  temperature: number;
  maxTokens: number;
  gpuLayers: 'auto' | number;
}

export interface AudioSettings {
  bgmEnabled: boolean;
  bgmVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
}

export interface GraphicsSettings {
  zoom: number;
  showMinimap: boolean;
}

export interface GameSettings {
  aiMode: AiMode;
  api: ApiSettings;
  local: LocalSettings;
  playerName: string;
  timeOfDay: TimeOfDay;
  audio: AudioSettings;
  graphics: GraphicsSettings;
}

export interface PlayerProfile {
  name: string;
  title: string;
  bio: string;
  spriteKey: string;
  portraitPath: string;
}

export interface GirlProfile {
  id: string;
  name: string;
  nickname: string;
  accentColor: string;
  spriteKey: string;
  portraitPath: string;
  personality: string;
  background: string;
  speechStyle: string;
  favoriteRooms: string[];
  homeRoom: string;
  greeting: string;
}

export interface CharactersData {
  playerDefault: PlayerProfile;
  girls: GirlProfile[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  engineLabel?: string;
}

export interface RoomDef {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  floorStyle: string;
  accentColor: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface DoorwayDef {
  x: number;
  y: number;
  w: number;
  h: number;
  connects: string[];
}

export interface FurnitureDef {
  type: string;
  tileX: number;
  tileY: number;
  w: number;
  h: number;
  collidable: boolean;
  glow?: boolean;
  label?: string;
}

export interface ManorLayout {
  tileSize: number;
  cols: number;
  rows: number;
  spawn: {
    roomId: string;
    tileX: number;
    tileY: number;
  };
  rooms: RoomDef[];
  doorways: DoorwayDef[];
  furniture: FurnitureDef[];
}

export interface LocalModelStatus {
  state: 'ready' | 'loading' | 'loaded' | 'missing' | 'downloading' | 'error';
  modelPath: string;
  fileName: string;
  sizeBytes: number;
  downloadProgress: number;
  backendInfo: string;
  errorMessage?: string;
}

export interface ChatResponsePayload {
  ok: boolean;
  reply?: string;
  engineLabel: string;
  latencyMs?: number;
  error?: string;
  usedFallback?: boolean;
}

export interface FetchModelsResult {
  ok: boolean;
  models: string[];
  latencyMs?: number;
  error?: string;
}

export interface MinimapSnapshot {
  playerX: number;
  playerY: number;
  playerRoomId: string;
  girls: Array<{
    id: string;
    name: string;
    accentColor: string;
    x: number;
    y: number;
    roomId: string;
    state: 'idle' | 'walking' | 'talking';
  }>;
}

export interface ManorBridgeAPI {
  getSettings: () => Promise<GameSettings>;
  saveSettings: (next: GameSettings) => Promise<GameSettings>;
  resetAllSettings: () => Promise<{ settings: GameSettings; characters: CharactersData }>;
  getCharacters: () => Promise<CharactersData>;
  saveCharacters: (next: CharactersData) => Promise<CharactersData>;
  resetGirlProfile: (girlId: string) => Promise<CharactersData>;
  getGirlMemory: (girlId: string) => Promise<ChatMessage[]>;
  getAllMemoryCounts: () => Promise<Record<string, number>>;
  clearGirlMemory: (girlId: string) => Promise<void>;
  fetchApiModels: (baseUrl: string, apiKey: string) => Promise<FetchModelsResult>;
  sendChat: (payload: {
    girlId: string;
    roomId: string;
    userText: string;
  }) => Promise<ChatResponsePayload>;
  getLocalModelStatus: () => Promise<LocalModelStatus>;
  warmupLocalModel: () => Promise<LocalModelStatus>;
  downloadLocalModel: () => Promise<LocalModelStatus>;
  selectCustomGgufFile: () => Promise<string | null>;
  openUserDataFolder: () => Promise<void>;
  onLocalModelProgress: (cb: (status: LocalModelStatus) => void) => () => void;
}
