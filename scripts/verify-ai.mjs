import fs from 'node:fs';
import path from 'node:path';

const chars = JSON.parse(fs.readFileSync(path.resolve('data/characters.default.json'), 'utf-8'));
const layout = JSON.parse(fs.readFileSync(path.resolve('data/manor.layout.json'), 'utf-8'));
const playerName = '惑格';

function buildFullPrompt(girl, roomName) {
  const r = (s) => s.replace(/\{\{user\}\}/gi, playerName);
  return [
    `你现在扮演角色「${girl.name}」（${girl.nickname}），正在与「${playerName}」面对面日常聊天。`,
    `【角色设定】`,
    `- 姓名：${girl.name}（${girl.nickname}）`,
    `- 性格与核心规则：${r(girl.personality)}`,
    `- 背景：${r(girl.background)}`,
    `- 说话风格：${r(girl.speechStyle)}`,
    `【当前场景】房间：${roomName}`,
    `【全局输出约束（必须 100% 严格遵守）】`,
    `1. 禁止机器人化：严格口语化，禁止学术报告、数据汇报、专业名词、高科技类比、现代科技隐喻、数据化分析、临时造词。`,
    `2. 语言风格：口语化、生活化，拒绝高深表达与复杂化表达。`,
    `3. 回应逻辑：贴合生活实际，不发散、不深入。`,
    `4. 禁止修辞手法：严格禁止比喻、拟人、借代、象征等一切修辞手法。`,
    `5. 禁止出现任何代指：禁止把${playerName}比作某物或用某物象征代表${playerName}。`,
    `6. 直接表达意图：以简单且直接表达角色本质意图的语句说话。`,
    `7. 严格遵守该角色人设中的每一项专属要求与禁止事项。`
  ].join('\n');
}

const baseUrl = (process.env.TEST_API_BASE || '').replace(/\/+$/, '');
const apiKey = process.env.TEST_API_KEY || '';
const modelId = process.env.TEST_API_MODEL || 'mimo-v2.6-pro';

console.log('=== 1. VERIFY UPDATED PERSONAS VIA MIMO API ===');
if (baseUrl && apiKey) {
  for (const [gid, promptText] of [
    ['girl_02', '茵格丽德，今天怎么一直在客厅看我呀？'],
    ['girl_08', '姐姐，我刚从外面回来，有点累了。'],
    ['girl_09', '伊莲娜，今天天气不错，要不要一起去花园？']
  ]) {
    const girl = chars.girls.find((g) => g.id === gid);
    const room = layout.rooms.find((r) => r.id === girl.homeRoom);
    const chatRes = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: modelId,
        messages: [
          { role: 'system', content: buildFullPrompt(girl, room.name) },
          { role: 'user', content: promptText }
        ],
        temperature: 0.8,
        max_tokens: 200
      })
    });
    if (!chatRes.ok) throw new Error(`Chat HTTP ${chatRes.status}`);
    const chatJson = await chatRes.json();
    const reply = chatJson.choices?.[0]?.message?.content?.trim();
    console.log(`[${girl.id} ${girl.name}] -> ${reply}`);
    if (!reply) throw new Error(`Empty reply for ${girl.name}`);
  }
} else {
  console.log('Skipped API check (no env TEST_API_BASE/TEST_API_KEY provided)');
}

console.log('\n=== 2. VERIFY LOCAL QWEN2.5-0.5B WITH UPDATED PERSONA ===');
const ggufPath = path.resolve('models/qwen2.5-0.5b-instruct-q4_k_m.gguf');
const girl06 = chars.girls.find((g) => g.id === 'girl_06');
const { getLlama, LlamaChatSession } = await import('node-llama-cpp');
const llama = await getLlama();
const model = await llama.loadModel({ modelPath: ggufPath });
const context = await model.createContext({ contextSize: 1024 });
const sequence = context.getSequence();
try {
  const session = new LlamaChatSession({
    contextSequence: sequence,
    systemPrompt: buildFullPrompt(girl06, '阳光客厅')
  });
  const localReply = await session.prompt('惑歌，哥哥回来啦。', {
    temperature: 0.75,
    maxTokens: 120
  });
  console.log(`[local ${girl06.name}] -> ${localReply.trim()}`);
  if (!localReply.trim()) throw new Error('Empty local reply');
} finally {
  sequence.dispose();
  await context.dispose();
  await model.dispose();
}

console.log('\n=== ALL UPDATED PERSONA CHECKS PASSED ===');
