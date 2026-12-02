import React, { useEffect, useState } from 'react';
import { Edit3, MapPin, MessageSquare, Navigation, X } from 'lucide-react';
import manorLayoutJson from '../../data/manor.layout.json';
import { soundEngine } from '../audio/soundEngine';
import { manorBridge } from '../services/bridge';
import type { GirlProfile, ManorLayout, MinimapSnapshot } from '../types/game';

const LAYOUT = manorLayoutJson as ManorLayout;

interface RosterModalProps {
  girls: GirlProfile[];
  minimap: MinimapSnapshot | null;
  onClose: () => void;
  onTeleportToGirl: (girlId: string) => void;
  onEditGirl: (girlId: string) => void;
}

export const RosterModal: React.FC<RosterModalProps> = ({
  girls,
  minimap,
  onClose,
  onTeleportToGirl,
  onEditGirl
}) => {
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    manorBridge.getAllMemoryCounts().then(setCounts).catch(() => {});
  }, []);

  const roomNameOf = (roomId: string) =>
    LAYOUT.rooms.find((r) => r.id === roomId)?.name || '星屿大宅';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'rgba(34, 21, 13, 0.5)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        zIndex: 35
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div
        className="wood-panel"
        style={{
          width: 'min(1040px, 95vw)',
          height: 'min(680px, 90vh)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden'
        }}
      >
        <div
          style={{
            padding: '14px 20px',
            background: '#FFF6E5',
            borderBottom: '2px solid #DEC09A',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: '19px', fontWeight: 800 }}>
              星屿大宅 · 住户手册（12 位少女）
            </h2>
            <div style={{ fontSize: '12px', color: '#8A6347', marginTop: '2px' }}>
              随时查看每位女孩当前所在房间，点击「去找她」可瞬移到她身旁聊天
            </div>
          </div>
          <button
            className="cozy-btn"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
          >
            <X size={16} />
            关闭 (Esc)
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '16px 20px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: '14px'
          }}
        >
          {girls.map((g) => {
            const live = minimap?.girls.find((m) => m.id === g.id);
            const curRoom = roomNameOf(live?.roomId || g.homeRoom);
            const msgCount = counts[g.id] || 0;

            return (
              <div
                key={g.id}
                style={{
                  background: '#FFFDF8',
                  border: '2px solid #D7B48A',
                  borderRadius: '14px',
                  padding: '12px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  boxShadow: '0 3px 10px rgba(80, 48, 22, 0.08)'
                }}
              >
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div
                    style={{
                      width: '74px',
                      height: '74px',
                      borderRadius: '12px',
                      border: `2.5px solid ${g.accentColor || '#7C4D32'}`,
                      background: '#FDF6E9',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'center',
                      flexShrink: 0,
                      overflow: 'hidden'
                    }}
                  >
                    <img
                      src={g.portraitPath}
                      alt={g.name}
                      className="pixel-art"
                      style={{ width: '68px', height: '68px', objectFit: 'contain' }}
                    />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#4B2E1E' }}>
                      {g.name}
                      <span style={{ fontSize: '12px', fontWeight: 500, color: '#8A6347', marginLeft: '6px' }}>
                        ({g.nickname})
                      </span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '12px',
                        color: '#A94F4F',
                        fontWeight: 700,
                        marginTop: '4px'
                      }}
                    >
                      <MapPin size={12} />
                      <span>当前：{curRoom}</span>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '11.5px',
                        color: '#8A6347',
                        marginTop: '3px'
                      }}
                    >
                      <MessageSquare size={12} />
                      <span>已保存记忆：{msgCount} 条消息</span>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    fontSize: '12px',
                    color: '#63432D',
                    lineHeight: 1.5,
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden'
                  }}
                >
                  {g.personality}
                </div>

                <div style={{ display: 'flex', gap: '8px', marginTop: 'auto' }}>
                  <button
                    className="cozy-btn cozy-btn-primary"
                    style={{ flex: 1, fontSize: '12px', padding: '6px 10px' }}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onTeleportToGirl(g.id);
                    }}
                  >
                    <Navigation size={13} />
                    去找她
                  </button>
                  <button
                    className="cozy-btn"
                    style={{ fontSize: '12px', padding: '6px 10px' }}
                    onClick={() => {
                      soundEngine.playUiClick();
                      onEditGirl(g.id);
                    }}
                  >
                    <Edit3 size={13} />
                    编辑人设
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
