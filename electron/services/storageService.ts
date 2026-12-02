import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { CharactersData, ChatMessage, GameSettings, GirlProfile, ManorLayout } from '../../src/types/game.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function resolveBundledDataDir(): string {
  const candidates = [
    path.join(process.resourcesPath || '', 'data'),
    path.resolve(process.cwd(), 'data'),
    path.resolve(__dirname, '..', 'data')
  ];
  for (const dir of candidates) {
    if (dir && fs.existsSync(path.join(dir, 'characters.default.json'))) {
      return dir;
    }
  }
  throw new Error('Could not locate bundled data directory.');
}

function getUserStoreDir(): string {
  const dir = path.join(app.getPath('userData'), 'starlight-manor-data');
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(dir, 'memories'), { recursive: true });
  return dir;
}

function readJson<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
}

function writeJson(filePath: string, data: unknown): void {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

export function getDefaultSettings(): GameSettings {
  const dataDir = resolveBundledDataDir();
  return readJson<GameSettings>(path.join(dataDir, 'settings.default.json'));
}

export function getDefaultCharacters(): CharactersData {
  const dataDir = resolveBundledDataDir();
  return readJson<CharactersData>(path.join(dataDir, 'characters.default.json'));
}

export function getManorLayout(): ManorLayout {
  const dataDir = resolveBundledDataDir();
  return readJson<ManorLayout>(path.join(dataDir, 'manor.layout.json'));
}

export function getSettings(): GameSettings {
  const storeDir = getUserStoreDir();
  const target = path.join(storeDir, 'settings.json');
  const defaults = getDefaultSettings();
  if (!fs.existsSync(target)) {
    writeJson(target, defaults);
    return defaults;
  }
  try {
    const saved = readJson<Partial<GameSettings>>(target);
    return {
      ...defaults,
      ...saved,
      api: { ...defaults.api, ...(saved.api || {}) },
      local: { ...defaults.local, ...(saved.local || {}) },
      audio: { ...defaults.audio, ...(saved.audio || {}) },
      graphics: { ...defaults.graphics, ...(saved.graphics || {}) }
    };
  } catch {
    writeJson(target, defaults);
    return defaults;
  }
}

export function saveSettings(next: GameSettings): GameSettings {
  const storeDir = getUserStoreDir();
  const target = path.join(storeDir, 'settings.json');
  writeJson(target, next);
  return next;
}

export function getCharacters(): CharactersData {
  const storeDir = getUserStoreDir();
  const target = path.join(storeDir, 'characters.json');
  const defaults = getDefaultCharacters();
  if (!fs.existsSync(target)) {
    writeJson(target, defaults);
    return defaults;
  }
  try {
    const saved = readJson<Partial<CharactersData>>(target);
    const savedMap = new Map((saved.girls || []).map((g) => [g.id, g]));
    const mergedGirls: GirlProfile[] = defaults.girls.map((def) => ({
      ...def,
      ...(savedMap.get(def.id) || {})
    }));
    return {
      playerDefault: { ...defaults.playerDefault, ...(saved.playerDefault || {}) },
      girls: mergedGirls
    };
  } catch {
    writeJson(target, defaults);
    return defaults;
  }
}

export function saveCharacters(next: CharactersData): CharactersData {
  const storeDir = getUserStoreDir();
  const target = path.join(storeDir, 'characters.json');
  writeJson(target, next);
  return next;
}

export function resetGirlProfile(girlId: string): CharactersData {
  const current = getCharacters();
  const defaults = getDefaultCharacters();
  const defGirl = defaults.girls.find((g) => g.id === girlId);
  if (!defGirl) return current;
  const next: CharactersData = {
    ...current,
    girls: current.girls.map((g) => (g.id === girlId ? defGirl : g))
  };
  return saveCharacters(next);
}

export function resetAllSettingsAndCharacters(): {
  settings: GameSettings;
  characters: CharactersData;
} {
  const settings = saveSettings(getDefaultSettings());
  const characters = saveCharacters(getDefaultCharacters());
  return { settings, characters };
}

function getMemoryPath(girlId: string): string {
  const safeId = girlId.replace(/[^a-zA-Z0-9_-]/g, '');
  return path.join(getUserStoreDir(), 'memories', `${safeId}.json`);
}

export function getGirlMemory(girlId: string): ChatMessage[] {
  const p = getMemoryPath(girlId);
  if (!fs.existsSync(p)) return [];
  try {
    return readJson<ChatMessage[]>(p);
  } catch {
    return [];
  }
}

export function appendGirlMessages(girlId: string, messages: ChatMessage[]): ChatMessage[] {
  const existing = getGirlMemory(girlId);
  const merged = [...existing, ...messages].slice(-100);
  writeJson(getMemoryPath(girlId), merged);
  return merged;
}

export function clearGirlMemory(girlId: string): void {
  const p = getMemoryPath(girlId);
  if (fs.existsSync(p)) {
    fs.unlinkSync(p);
  }
}

export function getAllMemoryCounts(): Record<string, number> {
  const dir = path.join(getUserStoreDir(), 'memories');
  const counts: Record<string, number> = {};
  if (!fs.existsSync(dir)) return counts;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.json')) continue;
    const id = file.replace(/\.json$/, '');
    try {
      const list = readJson<ChatMessage[]>(path.join(dir, file));
      counts[id] = Array.isArray(list) ? list.length : 0;
    } catch {
      counts[id] = 0;
    }
  }
  return counts;
}

export function getStoreDirectoryPath(): string {
  return getUserStoreDir();
}
