import type { ApiSettings, ChatResponsePayload, FetchModelsResult } from '../../src/types/game.js';
import type { LlmChatMessage } from './promptBuilder.js';

export function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/\/v\d+$/i.test(trimmed)) return trimmed;
  return `${trimmed}/v1`;
}

function stripThinkTags(text: string): string {
  return text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

export async function fetchAvailableModels(baseUrl: string, apiKey: string): Promise<FetchModelsResult> {
  const normalized = normalizeBaseUrl(baseUrl);
  if (!normalized) {
    return { ok: false, models: [], error: '请先填写 API 服务商地址（Base URL）。' };
  }
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (apiKey.trim()) {
      headers.Authorization = `Bearer ${apiKey.trim()}`;
    }

    const res = await fetch(`${normalized}/models`, {
      method: 'GET',
      headers,
      signal: controller.signal
    });

    const latencyMs = Date.now() - start;
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      if (res.status === 401 || res.status === 403) {
        return { ok: false, models: [], latencyMs, error: `鉴权失败 (${res.status})：请检查 API 密钥是否正确或已过期。` };
      }
      return {
        ok: false,
        models: [],
        latencyMs,
        error: `拉取模型列表失败 (${res.status})：${body.slice(0, 160) || res.statusText}`
      };
    }

    const json = (await res.json()) as {
      data?: Array<{ id?: string; name?: string }>;
      models?: Array<{ id?: string; name?: string }>;
    };
    const rawList = Array.isArray(json.data)
      ? json.data
      : Array.isArray(json.models)
      ? json.models
      : [];
    const models = rawList
      .map((item) => item.id || item.name || '')
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    if (models.length === 0) {
      return {
        ok: false,
        models: [],
        latencyMs,
        error: '连接成功，但接口返回的可用模型列表为空，请手动输入模型名称。'
      };
    }
    return { ok: true, models, latencyMs };
  } catch (err: unknown) {
    const latencyMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('abort')) {
      return { ok: false, models: [], latencyMs, error: '连接超时（15秒），请检查网络或服务商地址。' };
    }
    return { ok: false, models: [], latencyMs, error: `无法连接至服务商：${msg}` };
  } finally {
    clearTimeout(timer);
  }
}

export async function sendApiChat(
  api: ApiSettings,
  messages: LlmChatMessage[]
): Promise<ChatResponsePayload> {
  const normalized = normalizeBaseUrl(api.baseUrl);
  const engineLabel = `云端 API · ${api.model || '未选模型'}`;

  if (!normalized || !api.model.trim()) {
    return {
      ok: false,
      engineLabel,
      error: 'API 地址或模型名称未配置，请在设置中完成连接测试。'
    };
  }

  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 35000);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (api.apiKey.trim()) {
      headers.Authorization = `Bearer ${api.apiKey.trim()}`;
    }

    const res = await fetch(`${normalized}/chat/completions`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: api.model.trim(),
        messages,
        temperature: api.temperature ?? 0.8,
        max_tokens: api.maxTokens ?? 320
      })
    });

    const latencyMs = Date.now() - start;
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          engineLabel,
          latencyMs,
          error: `API 密钥无效或权限不足 (${res.status})。可在设置中切换为「本地小模型」继续聊天。`
        };
      }
      if (res.status === 404) {
        return {
          ok: false,
          engineLabel,
          latencyMs,
          error: `找不到接口或模型「${api.model}」(404)，请确认 Base URL 与模型 ID。`
        };
      }
      return {
        ok: false,
        engineLabel,
        latencyMs,
        error: `请求失败 (${res.status})：${errText.slice(0, 180) || res.statusText}`
      };
    }

    const data = (await res.json()) as {
      choices?: Array<{
        message?: { content?: string | Array<{ text?: string }> };
      }>;
    };

    const rawContent = data.choices?.[0]?.message?.content;
    let text = '';
    if (typeof rawContent === 'string') {
      text = rawContent;
    } else if (Array.isArray(rawContent)) {
      text = rawContent.map((p) => p.text || '').join('');
    }
    text = stripThinkTags(text);

    if (!text) {
      return {
        ok: false,
        engineLabel,
        latencyMs,
        error: '模型返回了空内容，请重试或更换模型。'
      };
    }

    return {
      ok: true,
      reply: text,
      engineLabel,
      latencyMs
    };
  } catch (err: unknown) {
    const latencyMs = Date.now() - start;
    const msg = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      engineLabel,
      latencyMs,
      error: msg.includes('abort')
        ? 'API 响应超时（35秒），可以稍后重试或切换为本地小模型。'
        : `网络请求异常：${msg}`
    };
  } finally {
    clearTimeout(timer);
  }
}
