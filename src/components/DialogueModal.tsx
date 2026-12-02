import React, { useEffect, useRef, useState } from 'react';
import { Edit3, MapPin, Send, Sparkles, Trash2, X } from 'lucide-react';
import manorLayoutJson from '../../data/manor.layout.json';
import { soundEngine } from '../audio/soundEngine';
import { manorBridge } from '../services/bridge';
import type { ChatMessage, GameSettings, GirlProfile, ManorLayout } from '../types/game';

const LAYOUT = manorLayoutJson as ManorLayout;

interface DialogueModalProps {
  girl: GirlProfile;
  roomId: string;
  settings: GameSettings;
  onClose: () => void;
  onEditGirl: (girlId: string) => void;
}

export const DialogueModal: React.FC<DialogueModalProps> = ({
  girl,
  roomId,
  settings,
  onClose,
  onEditGirl
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [statusNote, setStatusNote] = useState<string>('');
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  const room = LAYOUT.rooms.find((r) => r.id === roomId);
  const roomName = room?.name || '星屿大宅';
  const playerName = settings.playerName || '惑格';
  const resolvedGreeting = girl.greeting.replace(/\{\{user\}\}/gi, playerName);

  useEffect(() => {
    let active = true;
    manorBridge.getGirlMemory(girl.id).then((hist) => {
      if (!active) return;
      if (hist.length === 0) {
        setMessages([
          {
            id: 'greeting_init',
            role: 'assistant',
            content: resolvedGreeting,
            timestamp: Date.now(),
            engineLabel: '初次问候'
          }
        ]);
      } else {
        setMessages(hist);
      }
      setTimeout(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
      }, 30);
    });
    setTimeout(() => inputRef.current?.focus(), 80);
    return () => {
      active = false;
    };
  }, [girl.id, resolvedGreeting]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, sending]);

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || sending) return;
    if (!overrideText) setInput('');

    const tempUser: ChatMessage = {
      id: `tmp_u_${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: Date.now()
    };
    setMessages((prev) => [...prev, tempUser]);
    setSending(true);
    setStatusNote('');

    try {
      const res = await manorBridge.sendChat({
        girlId: girl.id,
        roomId,
        userText: text
      });

      if (res.ok && res.reply) {
        soundEngine.playReplyChime();
        setMessages((prev) => [
          ...prev,
          {
            id: `tmp_a_${Date.now()}`,
            role: 'assistant',
            content: res.reply!,
            timestamp: Date.now(),
            engineLabel: res.engineLabel
          }
        ]);
        if (res.usedFallback && res.error) {
          setStatusNote(`提示：${res.error}`);
        } else if (res.latencyMs) {
          setStatusNote(`${res.engineLabel} · ${(res.latencyMs / 1000).toFixed(1)}s`);
        }
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            content: `（${girl.name}似乎稍微走神了一下：${res.error || '连接失败'}）`,
            timestamp: Date.now(),
            engineLabel: '连接异常'
          }
        ]);
      }
    } finally {
      setSending(false);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  };

  const handleClearMemory = async () => {
    soundEngine.playUiClick();
    await manorBridge.clearGirlMemory(girl.id);
    setMessages([
      {
        id: 'greeting_reset',
        role: 'assistant',
        content: resolvedGreeting,
        timestamp: Date.now(),
        engineLabel: '全新开始'
      }
    ]);
    setStatusNote('已清空与她的历史对话记忆');
  };

  const quickTopics = [
    `今天在${roomName}感觉怎么样？`,
    '最近有什么开心的事吗？',
    '陪我一起在大宅逛逛吧～'
  ];

  const activeEngineText =
    settings.aiMode === 'api'
      ? `API · ${settings.api.model || '未配置'}`
      : '本地小模型 (Qwen2.5-0.5B)';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(34, 21, 13, 0.45)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        zIndex: 30
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          onClose();
        }
      }}
    >
      <div
        className="wood-panel"
        style={{
          width: 'min(960px, 95vw)',
          height: 'min(620px, 88vh)',
          display: 'grid',
          gridTemplateColumns: '240px 1fr',
          overflow: 'hidden'
        }}
      >
        {/* Left Portrait Column */}
        <div
          style={{
            background: 'linear-gradient(180deg, #F8EAD3 0%, #ECD5B3 100%)',
            borderRight: '2.5px solid #B57B50',
            padding: '18px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px',
            overflowY: 'auto'
          }}
        >
          <div
            style={{
              width: '164px',
              height: '164px',
              borderRadius: '16px',
              border: `3px solid ${girl.accentColor || '#7C4D32'}`,
              background: '#FFFDF8',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              overflow: 'hidden',
              boxShadow: 'inset 0 0 12px rgba(124,77,50,0.12)'
            }}
          >
            <img
              src={girl.portraitPath}
              alt={girl.name}
              className="pixel-art"
              style={{ width: '154px', height: '154px', objectFit: 'contain' }}
            />
          </div>

          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#4B2E1E' }}>
              {girl.name}
            </div>
            <div style={{ fontSize: '12.5px', color: '#8A5E42', marginTop: '2px' }}>
              小名：{girl.nickname}
            </div>
          </div>

          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '12px',
              fontWeight: 700,
              color: '#5E3B28',
              background: '#FFF8EB',
              border: '1.5px solid #CFA982',
              borderRadius: '999px',
              padding: '4px 10px'
            }}
          >
            <MapPin size={13} color="#C95F5F" />
            <span>{roomName}</span>
          </div>

          <div
            style={{
              width: '100%',
              background: 'rgba(255, 250, 240, 0.85)',
              borderRadius: '10px',
              padding: '10px',
              border: '1.5px solid #DFC29D',
              fontSize: '12px',
              lineHeight: 1.5,
              color: '#63432D'
            }}
          >
            <div style={{ fontWeight: 700, marginBottom: '4px', color: '#4B2E1E' }}>性格印象</div>
            <div>{girl.personality}</div>
          </div>

          <div style={{ marginTop: 'auto', width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button
              className="cozy-btn"
              style={{ width: '100%', fontSize: '12px' }}
              onClick={() => {
                soundEngine.playUiClick();
                onEditGirl(girl.id);
              }}
            >
              <Edit3 size={14} />
              编辑她的人设
            </button>
            <button
              className="cozy-btn cozy-btn-danger"
              style={{ width: '100%', fontSize: '12px' }}
              onClick={handleClearMemory}
            >
              <Trash2 size={14} />
              清空聊天记忆
            </button>
          </div>
        </div>

        {/* Right Chat Column */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
          {/* Header */}
          <div
            style={{
              padding: '12px 18px',
              borderBottom: '2px solid #E5CBA8',
              background: '#FFF7E8',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <Sparkles size={16} color="#D98B2B" />
              <span style={{ fontWeight: 800, fontSize: '15px' }}>
                正在与「{girl.name}」对话（已停步倾听）
              </span>
              <span
                style={{
                  fontSize: '11.5px',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: '#EFE0C6',
                  color: '#6E492F',
                  fontWeight: 600
                }}
              >
                {activeEngineText}
              </span>
            </div>

            <button
              className="cozy-btn"
              style={{ padding: '5px 12px', fontSize: '12.5px' }}
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
            >
              <X size={15} />
              告别继续逛 (Esc)
            </button>
          </div>

          {/* Chat History */}
          <div
            ref={listRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '16px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              background: '#FDF7EC'
            }}
          >
            {messages.map((m) => {
              const isUser = m.role === 'user';
              return (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start'
                  }}
                >
                  <div
                    style={{
                      fontSize: '11px',
                      color: '#8D694D',
                      marginBottom: '3px',
                      padding: '0 4px'
                    }}
                  >
                    {isUser ? settings.playerName || '惑格' : girl.name}
                    {m.engineLabel ? ` · ${m.engineLabel}` : ''}
                  </div>
                  <div
                    style={{
                      maxWidth: '78%',
                      padding: '10px 14px',
                      borderRadius: isUser ? '14px 14px 4px 14px' : '14px 14px 14px 4px',
                      background: isUser ? '#E6A15C' : '#FFFDF8',
                      color: isUser ? '#FFFDF8' : '#3B2618',
                      border: isUser ? '1.5px solid #B56E2E' : '1.5px solid #DFC39F',
                      fontSize: '14px',
                      lineHeight: 1.6,
                      whiteSpace: 'pre-wrap',
                      boxShadow: '0 2px 6px rgba(60, 35, 15, 0.06)'
                    }}
                  >
                    {m.content}
                  </div>
                </div>
              );
            })}

            {sending && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 6px' }}>
                <span style={{ fontSize: '12px', color: '#8A6347' }}>{girl.name} 正在思考回复</span>
                <span className="typing-dot" style={{ animationDelay: '0s' }} />
                <span className="typing-dot" style={{ animationDelay: '0.18s' }} />
                <span className="typing-dot" style={{ animationDelay: '0.36s' }} />
              </div>
            )}
          </div>

          {/* Quick Starter Chips & Input */}
          <div
            style={{
              padding: '10px 16px 14px',
              borderTop: '2px solid #E5CBA8',
              background: '#FFF7E8',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px'
            }}
          >
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
              {quickTopics.map((topic) => (
                <button
                  key={topic}
                  type="button"
                  disabled={sending}
                  onClick={() => handleSend(topic)}
                  style={{
                    fontSize: '11.5px',
                    padding: '4px 10px',
                    borderRadius: '999px',
                    border: '1.5px solid #D8B58D',
                    background: '#FFFDF8',
                    color: '#6E492F',
                    cursor: 'pointer'
                  }}
                >
                  {topic}
                </button>
              ))}
              {statusNote && (
                <span style={{ marginLeft: 'auto', fontSize: '11px', color: '#8D694D' }}>
                  {statusNote}
                </span>
              )}
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
              <textarea
                ref={inputRef}
                className="cozy-textarea"
                rows={2}
                placeholder={`和${girl.name}说点什么吧…（Enter 发送，Shift+Enter 换行）`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                style={{ resize: 'none', flex: 1 }}
              />
              <button
                className="cozy-btn cozy-btn-primary"
                disabled={sending || !input.trim()}
                onClick={() => handleSend()}
                style={{ height: '56px', padding: '0 20px' }}
              >
                <Send size={16} />
                发送
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
