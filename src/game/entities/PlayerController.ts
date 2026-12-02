import Phaser from 'phaser';
import { soundEngine } from '../../audio/soundEngine';

export class PlayerController {
  public readonly sprite: Phaser.Physics.Arcade.Sprite;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly nameTag: Phaser.GameObjects.Text;
  private cursors: Phaser.Types.Input.Keyboard.CursorKeys | null = null;
  private wasd: Record<'W' | 'A' | 'S' | 'D', Phaser.Input.Keyboard.Key> | null = null;

  private readonly speed = 195;
  private inputPaused = false;
  private walkTimer = 0;
  private lastStepAt = 0;

  constructor(scene: Phaser.Scene, spawnX: number, spawnY: number, playerName: string) {
    this.shadow = scene.add.image(spawnX, spawnY + 4, 'shadow_oval');
    this.shadow.setScale(0.95);

    this.sprite = scene.physics.add.sprite(spawnX, spawnY, 'player');
    this.sprite.setOrigin(0.5, 0.92);
    this.sprite.setScale(0.68);
    this.sprite.setCollideWorldBounds(true);

    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    body.setSize(22, 16);
    body.setOffset((this.sprite.width - 22) / 2, this.sprite.height - 20);

    this.nameTag = scene.add.text(spawnX, spawnY - 72, playerName, {
      fontFamily: '"Microsoft YaHei", "PingFang SC", sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#FFFDF7',
      backgroundColor: 'rgba(94, 59, 40, 0.85)',
      padding: { x: 6, y: 2 }
    });
    this.nameTag.setOrigin(0.5, 1);

    if (scene.input.keyboard) {
      this.cursors = scene.input.keyboard.createCursorKeys();
      this.wasd = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false)
      };
    }
  }

  public setInputPaused(paused: boolean): void {
    this.inputPaused = paused;
    if (paused) {
      this.sprite.setVelocity(0, 0);
    }
  }

  public setPlayerName(name: string): void {
    this.nameTag.setText(name || '惑格');
  }

  public teleportTo(x: number, y: number): void {
    this.sprite.setPosition(x, y);
    this.sprite.setVelocity(0, 0);
  }

  public update(time: number, delta: number): void {
    let vx = 0;
    let vy = 0;

    if (!this.inputPaused && this.cursors && this.wasd) {
      if (this.cursors.left.isDown || this.wasd.A.isDown) vx -= 1;
      if (this.cursors.right.isDown || this.wasd.D.isDown) vx += 1;
      if (this.cursors.up.isDown || this.wasd.W.isDown) vy -= 1;
      if (this.cursors.down.isDown || this.wasd.S.isDown) vy += 1;
    }

    if (vx !== 0 && vy !== 0) {
      const inv = 1 / Math.SQRT2;
      vx *= inv;
      vy *= inv;
    }

    this.sprite.setVelocity(vx * this.speed, vy * this.speed);

    if (vx < -0.1) this.sprite.setFlipX(true);
    else if (vx > 0.1) this.sprite.setFlipX(false);

    const moving = Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05;
    if (moving) {
      this.walkTimer += delta * 0.015;
      const bob = Math.abs(Math.sin(this.walkTimer)) * 3.5;
      this.sprite.setScale(0.68, 0.68 - Math.sin(this.walkTimer * 2) * 0.02);
      this.sprite.setAngle(Math.sin(this.walkTimer) * 2.5);
      this.shadow.setPosition(this.sprite.x, this.sprite.y + 2);
      this.shadow.setScale(0.95 - bob * 0.04);

      if (time - this.lastStepAt > 290) {
        this.lastStepAt = time;
        soundEngine.playStep();
      }
    } else {
      const breath = Math.sin(time * 0.004) * 0.015;
      this.sprite.setScale(0.68, 0.68 + breath);
      this.sprite.setAngle(0);
      this.shadow.setPosition(this.sprite.x, this.sprite.y + 2);
      this.shadow.setScale(0.95);
    }

    const footY = this.sprite.y;
    this.sprite.setDepth(footY);
    this.shadow.setDepth(footY - 2);
    this.nameTag.setPosition(this.sprite.x, this.sprite.y - 68);
    this.nameTag.setDepth(footY + 20);
  }
}
