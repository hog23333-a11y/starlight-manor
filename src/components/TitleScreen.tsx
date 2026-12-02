import React from 'react';
import { BookOpen, Play, Settings, Sparkles } from 'lucide-react';
import type { CharactersData, GameSettings } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface TitleScreenProps {
  characters: CharactersData;
  settings: GameSettings;
  onStartGame: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  characters,
  settings,
  onStartGame,
  onOpenSettings
}) => {
  const modeBadge =
    settings.aiMode === 'api'
      ? `云端 API (${settings.api.model || '未选模型'})`
      : '本地小模型 / 离线轻语';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background:
          'radial-gradient(circle at 50% 25%, #FFF2D8 0%, #F5D5AC 45%, #D99F72 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {/* Decorative soft bokeh */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'radial-gradient(rgba(255,255,255,0.45) 1.5px, transparent 1.5px)',
          backgroundSize: '36px 36px',
          opacity: 0.45,
          pointerEvents: 'none'
        }}
      />

      <div
        className="wood-panel"
        style={{
          width: 'min(920px, 95vw)',
          padding: '32px 36px',
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '20px'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: '#FCEAD2',
            border: '1.5px solid #D4A16D',
            padding: '4px 14px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 700,
            color: '#8C4D27'
          }}
        >
          <Sparkles size={14} />
          <span>2D 温馨像素 AI 生活模拟大宅 · 当前引擎：{modeBadge}</span>
        </div>

        <div style={{ textAlign: 'center' }}>
          <h1
            style={{
              margin: 0,
              fontSize: '40px',
              fontWeight: 900,
              letterSpacing: '2px',
              color: '#4B2E1E',
              textShadow: '0 2px 0 #F4D2A4'
            }}
          >
            星屿大宅 · Starlight Manor
          </h1>
          <p
            style={{
              margin: '8px 0 0',
              fontSize: '15px',
              color: '#7A543B'
            }}
          >
            操控「{settings.playerName || characters.playerDefault.name}」自由漫步 10 大温馨房间，与 12 位性格各异的少女随时随地开启真实 AI 对话
          </p>
        </div>

        {/* Pixel Sprite Parade */}
        <div
          style={{
            width: '100%',
            background: 'linear-gradient(180deg, #FDF6E8 0%, #EFE0C4 100%)',
            border: '2px solid #B57B50',
            borderRadius: '14px',
            padding: '16px 12px 10px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            gap: '8px',
            overflowX: 'auto'
          }}
        >
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              marginRight: '10px',
              paddingRight: '12px',
              borderRight: '2px dashed #D3AF87'
            }}
          >
            <img
              src="./assets/sprites/player.png"
              alt="主角"
              className="pixel-art animate-float-slow"
              style={{ height: '72px', width: 'auto' }}
            />
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                background: '#5E3B28',
                color: '#FFFDF7',
                padding: '2px 7px',
                borderRadius: '6px',
                marginTop: '4px'
              }}
            >
              主角
            </span>
          </div>

          {characters.girls.map((g, idx) => (
            <div
              key={g.id}
              title={`${g.name}（${g.nickname}）`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                minWidth: '48px'
              }}
            >
              <img
                src={`./assets/sprites/${g.spriteKey}.png`}
                alt={g.name}
                className="pixel-art animate-float-slow"
                style={{
                  height: '66px',
                  width: 'auto',
                  animationDelay: `${(idx % 4) * 0.35}s`
                }}
              />
              <span
                style={{
                  fontSize: '10.5px',
                  fontWeight: 700,
                  color: '#5E3B28',
                  marginTop: '4px',
                  whiteSpace: 'nowrap'
                }}
              >
                {g.nickname}
              </span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            className="cozy-btn cozy-btn-primary"
            style={{ fontSize: '16px', padding: '12px 32px', borderRadius: '12px' }}
            onClick={() => {
              soundEngine.unlockAndStart();
              soundEngine.playUiClick();
              onStartGame();
            }}
          >
            <Play size={18} fill="currentColor" />
            进入星屿大宅
          </button>

          <button
            className="cozy-btn"
            style={{ fontSize: '15px', padding: '12px 24px', borderRadius: '12px' }}
            onClick={() => {
              soundEngine.unlockAndStart();
              soundEngine.playUiClick();
              onOpenSettings();
            }}
          >
            <Settings size={17} />
            游戏与 AI 设置
          </button>
        </div>

        {/* Quick Controls Guide */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(140px, 1fr))',
            gap: '10px',
            width: '100%',
            background: '#F8ECD7',
            borderRadius: '12px',
            padding: '12px 16px',
            border: '1.5px solid #DEC19A',
            fontSize: '12px',
            color: '#63412B'
          }}
        >
          <div>
            <strong>WASD / 方向键</strong>
            <div style={{ color: '#8C664A' }}>在大宅自由散步</div>
          </div>
          <div>
            <strong>E / 空格 / 点击少女</strong>
            <div style={{ color: '#8C664A' }}>停步并开启 AI 对话</div>
          </div>
          <div>
            <strong>M 键 · 住户手册</strong>
            <div style={{ color: '#8C664A' }}>查看位置并一键去找她</div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <BookOpen size={16} color="#8C4D27" />
            <div>
              <strong>支持双引擎对话</strong>
              <div style={{ color: '#8C664A' }}>OpenAI API + 本地模型</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
