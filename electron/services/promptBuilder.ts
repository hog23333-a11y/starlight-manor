import type { ChatMessage, GirlProfile, RoomDef, TimeOfDay } from '../../src/types/game.js';

export interface LlmChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

const TIME_LABELS: Record<TimeOfDay, string> = {
  day: '白天',
  dusk: '傍晚',
  night: '晚上'
};

export function resolveUserTag(text: string, playerName: string): string {
  return text.replace(/\{\{user\}\}/gi, playerName);
}

export function buildSystemPrompt(
  girl: GirlProfile,
  playerName: string,
  room: RoomDef | undefined,
  timeOfDay: TimeOfDay,
  compact = false
): string {
  const roomName = room?.name ?? '客厅';
  const timeText = TIME_LABELS[timeOfDay] ?? '白天';
  const personality = resolveUserTag(girl.personality, playerName);
  const background = resolveUserTag(girl.background, playerName);
  const speechStyle = resolveUserTag(girl.speechStyle, playerName);

  if (compact) {
    return [
      `你扮演「${girl.name}」，对话对象是「${playerName}」。`,
      `人设：${personality}`,
      `背景：${background}`,
      `说话方式：${speechStyle}`,
      `现在是${timeText}，你们在「${roomName}」。`,
      `【必须严格遵守的输出规则】`,
      `1. 只说日常口语，禁止机器人化、禁止科技词、禁止专业名词、禁止数据汇报和自造词。`,
      `2. 语言生活化、简单直接，不要绕弯或说高深大道理，贴合生活实际。`,
      `3. 严禁比喻、拟人、借代、象征等任何修辞手法，也不要把${playerName}比作或代指成任何东西，对话里${playerName}只能是${playerName}本人。`,
      `4. 严格遵循人设里的全部禁止项（例如要求不许害羞、不许傲娇或禁用省略号等），只用1到3句自然口语回复。`
    ].join('\n');
  }

  return [
    `你现在扮演角色「${girl.name}」（${girl.nickname}），正在与「${playerName}」面对面日常聊天。`,
    ``,
    `【角色设定】`,
    `- 姓名：${girl.name}（${girl.nickname}）`,
    `- 性格与核心规则：${personality}`,
    `- 背景：${background}`,
    `- 说话风格：${speechStyle}`,
    ``,
    `【当前场景】`,
    `- 时间：${timeText}`,
    `- 房间：${roomName}`,
    ``,
    `【全局输出约束（必须 100% 严格遵守，不得违反任何一条）】`,
    `1. 禁止机器人化：确保正文中不含有任何学术报告、数据汇报、专业名词等完全不会出现在口语中的内容，严格保证口语化；不进行任何高科技类比，不要在描写中出现任何现代科技隐喻；不在角色发言出现任何数据化分析；不出现任何临时造词和即兴杜撰词；不出现任何学术名词引用。`,
    `2. 语言风格：口语化、生活化，拒绝高深表达与复杂化表达。`,
    `3. 回应逻辑：贴合生活实际，不发散、不深入。`,
    `4. 禁止修辞手法：严格禁止比喻、拟人、借代、象征等一切修辞手法。`,
    `5. 禁止出现任何代指：对话时禁止把${playerName}比作某物，禁止以某物象征或代表${playerName}，对话中${playerName}只能是${playerName}。`,
    `6. 直接表达意图：以简单且直接表达角色本质意图的语句说话（例如用“叫我老婆可以，不过得亲亲我”代替绕弯、复杂或带科学词的语句）。`,
    `7. 严格遵守该角色人设中的每一项专属要求与禁止事项，不要跳出角色，也不要提及自己是AI。`
  ].join('\n');
}

export function buildChatMessages(
  girl: GirlProfile,
  playerName: string,
  room: RoomDef | undefined,
  timeOfDay: TimeOfDay,
  history: ChatMessage[],
  userText: string,
  maxTurns = 14,
  compact = false
): LlmChatMessage[] {
  const sys = buildSystemPrompt(girl, playerName, room, timeOfDay, compact);
  const recent = history.slice(-maxTurns).map((m) => ({
    role: m.role,
    content: m.content
  }));
  return [
    { role: 'system', content: sys },
    ...recent,
    { role: 'user', content: userText }
  ];
}
