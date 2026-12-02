import Phaser from 'phaser';
import type { GirlProfile } from '../../types/game';
import type { ManorMapBuilder } from '../map/ManorMapBuilder';

export type GirlState = 'idle' | 'walking' | 'talking';

export class GirlNpc {
  public profile: GirlProfile;
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  public state: GirlState = 'idle';
  public currentRoomId: string;

  private readonly shadow: Phaser.GameObjects.Image;
  private readonly nameTag: Phaser.GameObjects.Text;
  private readonly talkIcon: Phaser.GameObjects.Image;
  private readonly mapBuilder: ManorMapBuilder;

  private targetPoint: { x: number; y: number } | null = null;
  private stateTimerMs: number;
  private walkAnimTime = Math.random() * 10;
  private readonly moveSpeed = 62;
  private lastDistCheck = 0;
  private stuckAccumulator = 0;
  private prevPos = { x: 0, y: 0 };

  constructor(
    scene: Phaser.Scene,
    profile: GirlProfile,
    mapBuilder: ManorMapBuilder,
    onClickGirl: (girl: GirlNpc) => void
  ) {
    this.profile = profile;
    this.mapBuilder = mapBuilder;
    this.currentRoomId = profile.homeRoom || 'living_room';

    const spawn = mapBuilder.getRandomWalkablePointInRoom(this.currentRoomId);
    this.prevPos = { ...spawn };

    this.shadow = scene.add.image(spawn.x, spawn.y + 2, 'shadow_oval');
    this.shadow.setScale(0.9);

    this.sprite = scene.physics.add.sprite(spawn.x, spawn.y, profile.spriteKey);
    this.sprite.setOrigin(0.5, 0.92);
    this.sprite.setScale(0.65);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setInteractive({ useHandCursor: true });
    this.sprite.on('pointerdown', () => onClickGirl(this));

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(22, 16);
    body.setOffset((this.sprite.width - 22) / 2, this.sprite.height - 20);

    this.nameTag = scene.add.text(spawn.x, spawn.y - 66, profile.name, {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#4A2F1D',
      backgroundColor: 'rgba(255, 249, 236, 0.88)',
      padding: { x: 5, y: 2 }
    });
    this.nameTag.setOrigin(0.5, 1);

    this.talkIcon = scene.add.image(spawn.x, spawn.y - 84, 'talk_bubble');
    this.talkIcon.setVisible(false);

    // Stagger initial wander timers so all 12 girls look natural and asynchronous
    this.stateTimerMs = 1500 + Math.random() * 4500;
  }

  public updateProfile(next: GirlProfile): void {
    this.profile = next;
    this.nameTag.setText(next.name);
  }

  public setHighlighted(active: boolean): void {
    this.talkIcon.setVisible(active || this.state === 'talking');
    this.nameTag.setBackgroundColor(
      active ? 'rgba(230, 161, 92, 0.96)' : 'rgba(255, 249, 236, 0.88)'
    );
    this.nameTag.setColor(active ? '#FFFDF7' : '#4A2F1D');
  }

  public beginTalking(playerX: number): void {
    this.state = 'talking';
    this.targetPoint = null;
    this.sprite.setVelocity(0, 0);
    // Face the player horizontally
    this.sprite.setFlipX(playerX < this.sprite.x);
    this.talkIcon.setVisible(true);
  }

  public endTalking(): void {
    if (this.state !== 'talking') return;
    this.state = 'idle';
    this.stateTimerMs = 2200 + Math.random() * 3200;
    this.talkIcon.setVisible(false);
  }

  private pickNextTarget(): void {
    const favorites =
      this.profile.favoriteRooms && this.profile.favoriteRooms.length > 0
        ? this.profile.favoriteRooms
        : [this.profile.homeRoom || 'living_room'];

    // 70% chance stay in current room for natural short strolls, 30% stroll to another favorite room
    const targetRoomId =
      Math.random() < 0.7
        ? this.currentRoomId
        : favorites[Math.floor(Math.random() * favorites.length)];

    this.targetPoint = this.mapBuilder.getRandomWalkablePointInRoom(targetRoomId);
    this.stuckAccumulator = 0;
    this.prevPos = { x: this.sprite.x, y: this.sprite.y };
  }

  public update(time: number, delta: number): void {
    const room = this.mapBuilder.getRoomAtWorldPos(this.sprite.x, this.sprite.y);
    if (room) {
      this.currentRoomId = room.id;
    }

    if (this.state === 'talking') {
      this.sprite.setVelocity(0, 0);
      const breath = Math.sin(time * 0.005) * 0.015;
      this.sprite.setScale(0.65, 0.65 + breath);
      this.sprite.setAngle(0);
    } else if (this.state === 'idle') {
      this.sprite.setVelocity(0, 0);
      const breath = Math.sin(time * 0.0038 + this.walkAnimTime) * 0.014;
      this.sprite.setScale(0.65, 0.65 + breath);
      this.sprite.setAngle(0);

      this.stateTimerMs -= delta;
      if (this.stateTimerMs <= 0) {
        if (Math.random() < 0.78) {
          this.state = 'walking';
          this.pickNextTarget();
          this.stateTimerMs = 8000;
        } else {
          // Stay standing, maybe glance the other direction
          this.sprite.setFlipX(!this.sprite.flipX);
          this.stateTimerMs = 2400 + Math.random() * 3000;
        }
      }
    } else if (this.state === 'walking') {
      if (!this.targetPoint) {
        this.state = 'idle';
        this.stateTimerMs = 2500 + Math.random() * 3500;
      } else {
        const dx = this.targetPoint.x - this.sprite.x;
        const dy = this.targetPoint.y - this.sprite.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 14) {
          this.sprite.setVelocity(0, 0);
          this.targetPoint = null;
          this.state = 'idle';
          this.stateTimerMs = 2800 + Math.random() * 4200;
        } else {
          const vx = (dx / dist) * this.moveSpeed;
          const vy = (dy / dist) * this.moveSpeed;
          this.sprite.setVelocity(vx, vy);
          if (vx < -2) this.sprite.setFlipX(true);
          else if (vx > 2) this.sprite.setFlipX(false);

          this.walkAnimTime += delta * 0.011;
          this.sprite.setScale(0.65, 0.65 - Math.sin(this.walkAnimTime * 2) * 0.018);
          this.sprite.setAngle(Math.sin(this.walkAnimTime) * 2.2);

          // Stuck detector: if she hits a wall/furniture corner for > 1.2s, calmly stop & idle
          if (time - this.lastDistCheck > 300) {
            const moved = Math.hypot(this.sprite.x - this.prevPos.x, this.sprite.y - this.prevPos.y);
            this.prevPos = { x: this.sprite.x, y: this.sprite.y };
            this.lastDistCheck = time;
            if (moved < 3) {
              this.stuckAccumulator += 300;
              if (this.stuckAccumulator >= 1200) {
                this.sprite.setVelocity(0, 0);
                this.targetPoint = null;
                this.state = 'idle';
                this.stateTimerMs = 2000 + Math.random() * 2500;
              }
            } else {
              this.stuckAccumulator = 0;
            }
          }
        }
      }
    }

    const footY = this.sprite.y;
    this.sprite.setDepth(footY);
    this.shadow.setPosition(this.sprite.x, footY + 2);
    this.shadow.setDepth(footY - 2);
    this.nameTag.setPosition(this.sprite.x, footY - 64);
    this.nameTag.setDepth(footY + 18);
    this.talkIcon.setPosition(
      this.sprite.x,
      footY - 84 + Math.sin(time * 0.007) * 3
    );
    this.talkIcon.setDepth(footY + 22);
  }
}
