import { app } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ChatMessage,
  ChatResponsePayload,
  GirlProfile,
  LocalModelStatus,
  LocalSettings,
  RoomDef,
  TimeOfDay
} from '../../src/types/game.js';
import { buildSystemPrompt } from './promptBuilder.js';

const MIN_MODEL_BYTES = 200 * 1024 * 1024;
const DOWNLOAD_URLS = [
  'https://hf-mirror.com/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf',
  'https://modelscope.cn/models/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/master/qwen2.5-0.5b-instruct-q4_k_m.gguf'
];

import type { Llama, LlamaContext, LlamaModel } from 'node-llama-cpp';

let cachedLlama: Llama | null = null;
let cachedModel: LlamaModel | null = null;
let cachedContext: LlamaContext | null = null;
let cachedModelPath = '';
let loadingPromise: Promise<void> | null = null;
let currentState: LocalModelStatus['state'] = 'missing';
let currentProgress = 0;
let currentError = '';
let backendInfo = 'Qwen2.5-0.5B (CPU/GPU 自适应)';

export function resolveModelPath(local: LocalSettings): string {
  if (local.customModelPath && fs.existsSync(local.customModelPath)) {
    return local.customModelPath;
  }
  const fileName = local.modelFileName || 'qwen2.5-0.5b-instruct-q4_k_m.gguf';
  const candidates = [
    path.join(app.getPath('userData'), 'models', fileName),
    path.join(process.resourcesPath || '', 'models', fileName),
    path.resolve(process.cwd(), 'models', fileName)
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) {
      return p;
    }
  }
  return candidates[0];
}

export function getLocalModelStatus(local: LocalSettings): LocalModelStatus {
  const modelPath = resolveModelPath(local);
  const exists = fs.existsSync(modelPath);
  const sizeBytes = exists ? fs.statSync(modelPath).size : 0;

  let state: LocalModelStatus['state'] = currentState;
  if (currentState !== 'downloading' && currentState !== 'loading') {
    if (cachedContext && cachedModelPath === modelPath) {
      state = 'loaded';
    } else if (exists && sizeBytes >= 10 * 1024 * 1024) {
      state = currentState === 'error' ? 'error' : 'ready';
    } else {
      state = 'missing';
    }
  }

  return {
    state,
    modelPath,
    fileName: path.basename(modelPath),
    sizeBytes,
    downloadProgress: currentProgress,
    backendInfo,
    errorMessage: currentError || undefined
  };
}

async function ensureModelLoaded(local: LocalSettings): Promise<void> {
  const modelPath = resolveModelPath(local);
  if (!fs.existsSync(modelPath) || fs.statSync(modelPath).size < 10 * 1024 * 1024) {
    currentState = 'missing';
    throw new Error('未检测到本地 GGUF 模型文件，将使用离线轻语引擎。');
  }

  if (cachedContext && cachedModelPath === modelPath) {
    currentState = 'loaded';
    return;
  }

  if (loadingPromise) {
    return loadingPromise;
  }

  loadingPromise = (async () => {
    currentState = 'loading';
    currentError = '';
    try {
      if (cachedContext) {
        await cachedContext.dispose();
        cachedContext = null;
      }
      if (cachedModel) {
        await cachedModel.dispose();
        cachedModel = null;
      }

      const { getLlama } = await import('node-llama-cpp');
      if (!cachedLlama) {
        cachedLlama = await getLlama();
        backendInfo = `node-llama-cpp (${cachedLlama.gpu ? String(cachedLlama.gpu) : 'CPU'})`;
      }

      const gpuLayers = local.gpuLayers === 'auto' ? undefined : Number(local.gpuLayers);
      cachedModel = await cachedLlama.loadModel({
        modelPath,
        ...(typeof gpuLayers === 'number' && !Number.isNaN(gpuLayers) ? { gpuLayers } : {})
      });
      cachedContext = await cachedModel.createContext({
        contextSize: 2048
      });
      cachedModelPath = modelPath;
      currentState = 'loaded';
    } catch (err: unknown) {
      currentState = 'error';
      currentError = err instanceof Error ? err.message : String(err);
      throw err;
    } finally {
      loadingPromise = null;
    }
  })();

  return loadingPromise;
}

export async function warmupLocalModel(local: LocalSettings): Promise<LocalModelStatus> {
  try {
    await ensureModelLoaded(local);
  } catch {
    // status already records error/missing
  }
  return getLocalModelStatus(local);
}

export async function downloadDefaultModel(
  local: LocalSettings,
  onProgress: (status: LocalModelStatus) => void
): Promise<LocalModelStatus> {
  const fileName = local.modelFileName || 'qwen2.5-0.5b-instruct-q4_k_m.gguf';
  const targetDir = path.join(app.getPath('userData'), 'models');
  fs.mkdirSync(targetDir, { recursive: true });
  const targetPath = path.join(targetDir, fileName);
  const tmpPath = `${targetPath}.part`;

  currentState = 'downloading';
  currentProgress = 0;
  currentError = '';
  onProgress(getLocalModelStatus(local));

  for (const url of DOWNLOAD_URLS) {
    try {
      const res = await fetch(url, { redirect: 'follow' });
      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }
      const total = Number(res.headers.get('content-length') || 0);
      const outStream = fs.createWriteStream(tmpPath);
      const reader = res.body.getReader();
      let received = 0;
      let lastEmit = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          outStream.write(value);
          received += value.byteLength;
          if (total > 0) {
            currentProgress = Math.min(99, Math.round((received / total) * 100));
          }
          const now = Date.now();
          if (now - lastEmit > 250) {
            lastEmit = now;
            onProgress(getLocalModelStatus(local));
          }
        }
      }

      await new Promise<void>((resolve, reject) => {
        outStream.end(() => resolve());
        outStream.on('error', reject);
      });

      const finalSize = fs.statSync(tmpPath).size;
      if (finalSize < MIN_MODEL_BYTES) {
        throw new Error(`下载文件不完整 (${finalSize} bytes)`);
      }

      fs.renameSync(tmpPath, targetPath);
      currentProgress = 100;
      currentState = 'ready';
      onProgress(getLocalModelStatus(local));
      return getLocalModelStatus(local);
    } catch (err: unknown) {
      if (fs.existsSync(tmpPath)) {
        fs.unlinkSync(tmpPath);
      }
      currentError = err instanceof Error ? err.message : String(err);
    }
  }

  currentState = 'error';
  onProgress(getLocalModelStatus(local));
  return getLocalModelStatus(local);
}

export function generateFallbackReply(
  girl: GirlProfile,
  playerName: string,
  room: RoomDef | undefined,
  userText: string
): string {
  const roomName = room?.name ?? '客厅';
  const text = userText.trim();
  const q = text.toLowerCase();
  const resolve = (s: string) => s.replace(/\{\{user\}\}/gi, playerName);

  if (girl.id === 'girl_09') {
    if (/(喜欢|爱|亲|抱)/.test(q)) {
      return `${playerName}你终于主动说这个了！我也超喜欢你的，快点过来抱抱我吧！`;
    }
    return `未婚夫${playerName}，我刚才在${roomName}等你呢，你要去哪里我都陪着你一起去！`;
  }

  if (girl.id === 'girl_12') {
    return `我在${roomName}打扫，您有什么吩咐请直说。（心声：${playerName}好帅，好想一直在您身边撒娇，真想抱住您）`;
  }

  if (girl.id === 'girl_11') {
    return `好呀，兄长！不管你想做什么我都听你的，现在就去办！`;
  }

  if (/(你好|早|晚安|嗨|哈喽|hello|hi)/i.test(q)) {
    return resolve(girl.greeting);
  }
  if (/(喜欢|爱|可爱|好看|夸|贴贴|抱|亲)/i.test(q)) {
    if (girl.id === 'girl_03') {
      return `亲爱的……我也好喜欢你……想一直贴着你（害羞）`;
    }
    if (girl.id === 'girl_07') {
      return `亲爱的……别光说……过来，我要抱你，还要亲你。`;
    }
    return `${playerName}，我也喜欢你，快过来让我抱抱贴贴好不好？`;
  }
  if (/(饿|吃|喝|茶|咖啡|甜点|蛋糕|饭)/i.test(q)) {
    return `我也想吃点东西了，${playerName}我们一起去厨房和餐厅看看吧，你想吃什么我陪你拿。`;
  }
  if (/(累|困|辛苦|休息|睡)/i.test(q)) {
    return `${playerName}累了就在${roomName}坐着歇会儿吧，或者去卧室躺一会儿，我陪着你。`;
  }

  return `${playerName}，你在${roomName}找我聊天我挺开心的，有什么想说的直接跟我讲就行。`;
}

export async function chatLocal(
  girl: GirlProfile,
  playerName: string,
  room: RoomDef | undefined,
  timeOfDay: TimeOfDay,
  history: ChatMessage[],
  userText: string,
  local: LocalSettings
): Promise<ChatResponsePayload> {
  const start = Date.now();
  try {
    await ensureModelLoaded(local);
    if (!cachedContext) {
      throw new Error('Local context unavailable');
    }

    const { LlamaChatSession } = await import('node-llama-cpp');
    const systemPrompt = buildSystemPrompt(girl, playerName, room, timeOfDay, true);
    const sequence = cachedContext.getSequence();
    try {
      const session = new LlamaChatSession({
        contextSequence: sequence,
        systemPrompt
      });

      const recent = history.slice(-6);
      if (recent.length > 0) {
        const mapped = [
          { type: 'system' as const, text: systemPrompt },
          ...recent.map((m) =>
            m.role === 'user'
              ? { type: 'user' as const, text: m.content }
              : { type: 'model' as const, response: [m.content] }
          )
        ];
        session.setChatHistory(mapped);
      }

      const rawReply = await session.prompt(userText, {
        temperature: local.temperature ?? 0.75,
        maxTokens: local.maxTokens ?? 200
      });

      const cleaned = rawReply.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
      if (!cleaned) {
        throw new Error('本地模型返回空响应');
      }

      return {
        ok: true,
        reply: cleaned,
        engineLabel: `本地模型 · ${path.basename(cachedModelPath)}`,
        latencyMs: Date.now() - start
      };
    } finally {
      sequence.dispose();
    }
  } catch (err: unknown) {
    const fallback = generateFallbackReply(girl, playerName, room, userText);
    return {
      ok: true,
      reply: fallback,
      engineLabel: '离线轻语模式（本地兜底）',
      latencyMs: Date.now() - start,
      usedFallback: true,
      error: err instanceof Error ? err.message : String(err)
    };
  }
}
