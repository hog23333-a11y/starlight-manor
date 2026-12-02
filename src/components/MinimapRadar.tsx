import React from 'react';
import manorLayoutJson from '../../data/manor.layout.json';
import type { ManorLayout, MinimapSnapshot } from '../types/game';

const LAYOUT = manorLayoutJson as ManorLayout;

interface MinimapRadarProps {
  snapshot: MinimapSnapshot | null;
}

export const MinimapRadar: React.FC<MinimapRadarProps> = ({ snapshot }) => {
  const scale = 2.65;
  const width = Math.round(LAYOUT.cols * scale);
  const height = Math.round(LAYOUT.rows * scale);
  const ts = LAYOUT.tileSize;

  return (
    <div
      className="wood-plaque"
      style={{
        padding: '8px',
        display: 'flex',
        flexDirection: 'column',
        gap: '6px'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          fontSize: '11px',
          fontWeight: 700,
          color: '#5E3B28'
        }}
      >
        <span>大宅位置雷达</span>
        <span style={{ fontWeight: 500, color: '#8A664C' }}>12位少女实时位置</span>
      </div>

      <div
        style={{
          position: 'relative',
          width: `${width}px`,
          height: `${height}px`,
          background: '#4A2E1E',
          borderRadius: '6px',
          overflow: 'hidden',
          border: '1.5px solid #7C4D32'
        }}
      >
        {LAYOUT.rooms.map((r) => {
          const isCurrent = snapshot?.playerRoomId === r.id;
          return (
            <div
              key={r.id}
              title={r.name}
              style={{
                position: 'absolute',
                left: `${r.x * scale}px`,
                top: `${r.y * scale}px`,
                width: `${r.w * scale}px`,
                height: `${r.h * scale}px`,
                backgroundColor: r.accentColor,
                opacity: isCurrent ? 0.96 : 0.72,
                outline: isCurrent ? '1.5px solid #FFFDF7' : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '8.5px',
                fontWeight: 700,
                color: '#2B1B12',
                textShadow: '0 0 2px rgba(255,255,255,0.75)'
              }}
            >
              {r.name.replace(/温馨|静谧|像素|元气|暖香|阳光|泡泡|整洁|欢聚|星光/, '')}
            </div>
          );
        })}

        {snapshot?.girls.map((g) => (
          <div
            key={g.id}
            title={`${g.name}`}
            style={{
              position: 'absolute',
              left: `${(g.x / ts) * scale - 3}px`,
              top: `${(g.y / ts) * scale - 3}px`,
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: g.accentColor || '#E07A8B',
              border: '1px solid #FFFDF7',
              boxShadow: '0 0 2px rgba(0,0,0,0.6)',
              pointerEvents: 'none'
            }}
          />
        ))}

        {snapshot && (
          <div
            title="你在这里"
            style={{
              position: 'absolute',
              left: `${(snapshot.playerX / ts) * scale - 4.5}px`,
              top: `${(snapshot.playerY / ts) * scale - 4.5}px`,
              width: '9px',
              height: '9px',
              borderRadius: '50%',
              backgroundColor: '#FFE066',
              border: '1.5px solid #3B2618',
              boxShadow: '0 0 5px #FFFDF7',
              pointerEvents: 'none'
            }}
          />
        )}
      </div>
    </div>
  );
};
