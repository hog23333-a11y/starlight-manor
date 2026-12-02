import Phaser from 'phaser';
import type { ManorLayout, RoomDef } from '../../types/game';

export class ManorMapBuilder {
  public readonly layout: ManorLayout;
  public readonly wallGroup: Phaser.Physics.Arcade.StaticGroup;
  public readonly furnitureGroup: Phaser.Physics.Arcade.StaticGroup;
  public readonly glowPoints: Array<{ x: number; y: number; color: number }> = [];
  private blockedGrid: Uint8Array;

  constructor(private scene: Phaser.Scene, layout: ManorLayout) {
    this.layout = layout;
    this.wallGroup = scene.physics.add.staticGroup();
    this.furnitureGroup = scene.physics.add.staticGroup();
    this.blockedGrid = new Uint8Array(layout.cols * layout.rows);
    this.build();
  }

  private setBlocked(tx: number, ty: number, blocked: boolean): void {
    if (tx < 0 || ty < 0 || tx >= this.layout.cols || ty >= this.layout.rows) return;
    this.blockedGrid[ty * this.layout.cols + tx] = blocked ? 1 : 0;
  }

  public isTileBlocked(tx: number, ty: number): boolean {
    if (tx < 0 || ty < 0 || tx >= this.layout.cols || ty >= this.layout.rows) return true;
    return this.blockedGrid[ty * this.layout.cols + tx] === 1;
  }

  private isDoorwayTile(tx: number, ty: number): boolean {
    for (const d of this.layout.doorways) {
      if (tx >= d.x && tx < d.x + d.w && ty >= d.y && ty < d.y + d.h) {
        return true;
      }
    }
    return false;
  }

  private build(): void {
    const ts = this.layout.tileSize;
    const { cols, rows } = this.layout;

    // Start by marking entire grid blocked, then carve room interiors & doorways
    this.blockedGrid.fill(1);

    // 1. Render room floors
    for (const room of this.layout.rooms) {
      const floorKey = `floor_${room.floorStyle}`;
      for (let ty = room.y; ty < room.y + room.h; ty++) {
        for (let tx = room.x; tx < room.x + room.w; tx++) {
          const img = this.scene.add.image(tx * ts + ts / 2, ty * ts + ts / 2, floorKey);
          img.setDepth(-100);
          this.setBlocked(tx, ty, false);
        }
      }

      // Subtle room floor watermark label in corner
      const tag = this.scene.add.text(
        room.x * ts + 14,
        room.y * ts + 10,
        room.name,
        {
          fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
          fontSize: '13px',
          color: room.id === 'arcade' ? '#D6DDF8' : '#5E3B28',
          backgroundColor: room.id === 'arcade' ? 'rgba(30,36,64,0.45)' : 'rgba(255,248,234,0.68)',
          padding: { x: 6, y: 3 }
        }
      );
      tag.setDepth(-90);
      tag.setAlpha(0.82);
    }

    // 2. Render doorway floor connectors
    for (const d of this.layout.doorways) {
      const targetRoom = this.layout.rooms.find((r) => r.id === d.connects[0]);
      const floorKey = targetRoom ? `floor_${targetRoom.floorStyle}` : 'floor_honey_oak';
      for (let ty = d.y; ty < d.y + d.h; ty++) {
        for (let tx = d.x; tx < d.x + d.w; tx++) {
          const img = this.scene.add.image(tx * ts + ts / 2, ty * ts + ts / 2, floorKey);
          img.setDepth(-100);
          // Warm threshold accent
          const strip = this.scene.add.rectangle(
            tx * ts + ts / 2,
            ty * ts + ts / 2,
            ts,
            ts,
            0xe6a15c,
            0.14
          );
          strip.setDepth(-95);
          this.setBlocked(tx, ty, false);
        }
      }
    }

    // 3. Build perimeter & partition walls wherever a tile is still blocked and adjacent to an open tile
    for (let ty = 0; ty < rows; ty++) {
      for (let tx = 0; tx < cols; tx++) {
        if (!this.isTileBlocked(tx, ty)) continue;
        if (this.isDoorwayTile(tx, ty)) continue;

        // Check if inside outer garden boundary for fence vs solid wall
        const isGardenEdge =
          (tx === 75 && ty >= 36) ||
          (ty === 53 && tx >= 27) ||
          (tx === 27 && ty >= 37 && ty <= 52 && !this.isDoorwayTile(tx, ty));
        const texKey = isGardenEdge && ty >= 37 ? 'wall_garden_fence' : 'wall_manor';

        const wall = this.wallGroup.create(tx * ts + ts / 2, ty * ts + ts / 2, texKey) as Phaser.Physics.Arcade.Image;
        wall.setDepth(ty * ts + ts * 0.4);
        wall.refreshBody();
      }
    }

    // 4. Place furniture sprites & colliders
    for (const item of this.layout.furniture) {
      const texKey = `furn_${item.type}`;
      const cx = item.tileX * ts + (item.w * ts) / 2;
      const cy = item.tileY * ts + (item.h * ts) / 2;

      if (!item.collidable) {
        const rug = this.scene.add.image(cx, cy, texKey);
        rug.setDepth(-85);
        continue;
      }

      const sprite = this.furnitureGroup.create(cx, cy, texKey) as Phaser.Physics.Arcade.Image;
      // Depth sorted at bottom edge so characters walk behind top edge and in front of bottom edge
      sprite.setDepth(item.tileY * ts + item.h * ts - 4);
      const body = sprite.body as Phaser.Physics.Arcade.StaticBody;
      // Slightly forgiving hitbox at lower 75% for cozy RPG overlap feel
      const bw = Math.max(16, item.w * ts - 8);
      const bh = Math.max(14, item.h * ts * 0.72);
      body.setSize(bw, bh);
      body.setOffset((sprite.width - bw) / 2, sprite.height - bh - 2);
      sprite.refreshBody();

      // Mark tiles occupied by collidable furniture as blocked for NPC pathing
      for (let dy = 0; dy < item.h; dy++) {
        for (let dx = 0; dx < item.w; dx++) {
          this.setBlocked(item.tileX + dx, item.tileY + dy, true);
        }
      }

      if (item.glow) {
        this.glowPoints.push({ x: cx, y: cy - 6, color: 0xffd082 });
      }
    }
  }

  public getRoomAtWorldPos(x: number, y: number): RoomDef | undefined {
    const ts = this.layout.tileSize;
    const tx = Math.floor(x / ts);
    const ty = Math.floor(y / ts);
    return this.layout.rooms.find(
      (r) => tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h
    );
  }

  public getRandomWalkablePointInRoom(roomId: string): { x: number; y: number } {
    const room = this.layout.rooms.find((r) => r.id === roomId) ?? this.layout.rooms[0];
    const ts = this.layout.tileSize;
    for (let attempt = 0; attempt < 40; attempt++) {
      const tx = room.x + 1 + Math.floor(Math.random() * Math.max(1, room.w - 2));
      const ty = room.y + 1 + Math.floor(Math.random() * Math.max(1, room.h - 2));
      if (!this.isTileBlocked(tx, ty)) {
        return { x: tx * ts + ts / 2, y: ty * ts + ts / 2 };
      }
    }
    return {
      x: (room.x + Math.floor(room.w / 2)) * ts + ts / 2,
      y: (room.y + Math.floor(room.h / 2)) * ts + ts / 2
    };
  }

  public getNearestWalkableNear(targetX: number, targetY: number): { x: number; y: number } {
    const ts = this.layout.tileSize;
    const baseTx = Math.floor(targetX / ts);
    const baseTy = Math.floor(targetY / ts);
    const offsets = [
      [0, 2],
      [2, 0],
      [-2, 0],
      [0, -2],
      [1, 1],
      [-1, 1],
      [1, -1],
      [-1, -1]
    ];
    for (const [ox, oy] of offsets) {
      const tx = baseTx + ox;
      const ty = baseTy + oy;
      if (!this.isTileBlocked(tx, ty)) {
        return { x: tx * ts + ts / 2, y: ty * ts + ts / 2 };
      }
    }
    return { x: targetX, y: targetY };
  }
}
