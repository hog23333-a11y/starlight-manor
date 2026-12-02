import React from 'react';
import {
  BookHeart,
  Home,
  MessageCircle,
  Moon,
  Settings,
  Sun,
  Sunrise,
  Volume2,
  VolumeX
} from 'lucide-react';
import type { GameSettings, GirlProfile, MinimapSnapshot, TimeOfDay } from '../types/game';
import { MinimapRadar } from './MinimapRadar';
import { soundEngine } from '../audio/soundEngine';

interface HudOverlayProps {
  currentRoom: { roomId: string; name: string; subtitle: string };
  nearbyGirl: GirlProfile | null;
  minimap: MinimapSnapshot | null;
  settings: GameSettings;
  toastText: string | null;
  onOpenSettings: () => void;
  onOpenRoster: () => void;
  onBackTitle: () => void;
  onToggleTime: (tod: TimeOfDay) => void;
  onToggleBgm: () => void;
  onStartTalkNearby: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  currentRoom,
  nearbyGirl,
  minimap,
  settings,
  toastText,
  onOpenSettings,
  onOpenRoster,
  onBackTitle,
  onToggleTime,
  onToggleBgm,
  onStartTalkNearby
}) => {
  const nextTime: TimeOfDay =
    settings.timeOfDay === 'day' ? 'dusk' : settings.timeOfDay === 'dusk' ? 'night' : 'day';
  const timeLabel =
    settings.timeOfDay === 'day' ? '白昼暖阳' : settings.timeOfDay === 'dusk' ? '橘色黄昏' : '暖灯夜晚';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        zIndex: 10
      }}
    >
      {/* Top Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
        {/* Top Left: Room Banner & Quick Toggles */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', pointerEvents: 'auto' }}>
          <div
            className="wood-plaque"
            style={{
              padding: '10px 16px',
              minWidth: '230px'
            }}
          >
            <div style={{ fontSize: '16px', fontWeight: 800, color: '#4B2E1E' }}>
              {currentRoom.name}
            </div>
            <div style={{ fontSize: '12px', color: '#8A6449', marginTop: '2px' }}>
              {currentRoom.subtitle}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            <button
              className="cozy-btn"
              style={{ padding: '5px 10px', fontSize: '12px' }}
              onClick={() => {
                soundEngine.playUiClick();
                onToggleTime(nextTime);
              }}
              title="切换昼夜光影"
            >
              {settings.timeOfDay === 'day' ? (
                <Sun size={14} color="#D98B2B" />
              ) : settings.timeOfDay === 'dusk' ? (
                <Sunrise size={14} color="#D9653B" />
              ) : (
                <Moon size={14} color="#586CA8" />
              )}
              <span>{timeLabel}</span>
            </button>

            <button
              className="cozy-btn"
              style={{ padding: '5px 10px', fontSize: '12px' }}
              onClick={() => {
                soundEngine.playUiClick();
                onToggleBgm();
              }}
              title="开关温馨背景音乐"
            >
              {settings.audio.bgmEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              <span>{settings.audio.bgmEnabled ? '音乐开' : '静音'}</span>
            </button>

            <span
              className="wood-plaque"
              style={{
                padding: '5px 10px',
                fontSize: '11.5px',
                fontWeight: 600,
                color: '#6C4930',
                display: 'inline-flex',
                alignItems: 'center'
              }}
            >
              {settings.aiMode === 'api'
                ? `AI: ${settings.api.model || 'API'}`
                : 'AI: 本地小模型'}
            </span>
          </div>
        </div>

        {/* Top Right: Action Buttons + Minimap */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px', pointerEvents: 'auto' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="cozy-btn cozy-btn-sage"
              onClick={() => {
                soundEngine.playUiClick();
                onOpenRoster();
              }}
            >
              <BookHeart size={15} />
              住户手册 (M)
            </button>
            <button
              className="cozy-btn cozy-btn-primary"
              onClick={() => {
                soundEngine.playUiClick();
                onOpenSettings();
              }}
            >
              <Settings size={15} />
              设置 (Esc)
            </button>
            <button
              className="cozy-btn"
              onClick={() => {
                soundEngine.playUiClick();
                onBackTitle();
              }}
              title="返回开始界面"
            >
              <Home size={15} />
            </button>
          </div>

          {settings.graphics.showMinimap && <MinimapRadar snapshot={minimap} />}
        </div>
      </div>

      {/* Bottom Center: Nearby Prompt & Toast */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '6px'
        }}
      >
        {toastText && (
          <div
            className="wood-plaque"
            style={{
              padding: '7px 16px',
              background: 'rgba(75, 46, 30, 0.92)',
              color: '#FFF8EB',
              fontSize: '13px',
              fontWeight: 600
            }}
          >
            {toastText}
          </div>
        )}

        {nearbyGirl && (
          <button
            className="cozy-btn cozy-btn-primary"
            style={{
              pointerEvents: 'auto',
              padding: '9px 20px',
              fontSize: '14px',
              borderRadius: '999px'
            }}
            onClick={onStartTalkNearby}
          >
            <MessageCircle size={16} />
            <span>
              按 <strong>E</strong> 或点击与「{nearbyGirl.name}」对话
            </span>
          </button>
        )}
      </div>
    </div>
  );
};
