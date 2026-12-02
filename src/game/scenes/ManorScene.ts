import Phaser from 'phaser';
import manorLayoutJson from '../../../data/manor.layout.json';
import type { CharactersData, GameSettings, GirlProfile, ManorLayout, TimeOfDay } from '../../types/game';
import { EventBus } from '../EventBus';
import { GirlNpc } from '../entities/GirlNpc';
import { PlayerController } from '../entities/PlayerController';
import { ManorMapBuilder } from '../map/ManorMapBuilder';
import { generateManorTextures } from '../textures/TilesetGenerator';
import { soundEngine } from '../../audio/soundEngine';

const LAYOUT = manorLayoutJson as ManorLayout;

export class ManorScene extends Phaser.Scene {
  private mapBuilder!: ManorMapBuilder;
  private player!: PlayerController;
  private girls: GirlNpc[] = [];
  private activeGirl: GirlNpc | null = null;
  private nearbyGirl: GirlNpc | null = null;
  private currentRoomId = '';

  private timeTintOverlay!: Phaser.GameObjects.Rectangle;
  private glowSprites: Phaser.GameObjects.Image[] = [];
  private interactKeyE: Phaser.Input.Keyboard.Key | null = null;
  private interactKeySpace: Phaser.Input.Keyboard.Key | null = null;

  private lastMinimapBroadcast = 0;
  private inputLocked = false;
  private initialCharacters: CharactersData;
  private initialSettings: GameSettings;
  private unsubs: Array<() => void> = [];

  constructor(characters: CharactersData, settings: GameSettings) {
    super('ManorScene');
    this.initialCharacters = characters;
    this.initialSettings = settings;
  }

  preload(): void {
    this.load.image('player', './assets/sprites/player.png');
    for (const g of this.initialCharacters.girls) {
      this.load.image(g.spriteKey, `./assets/sprites/${g.spriteKey}.png`);
    }
  }

  create(): void {
    generateManorTextures(this);

    const ts = LAYOUT.tileSize;
    const worldW = LAYOUT.cols * ts;
    const worldH = LAYOUT.rows * ts;

    this.physics.world.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBounds(0, 0, worldW, worldH);
    this.cameras.main.setBackgroundColor('#2B211A');
    this.cameras.main.setZoom(this.initialSettings.graphics.zoom || 1.35);

    this.mapBuilder = new ManorMapBuilder(this, LAYOUT);

    const spawnX = LAYOUT.spawn.tileX * ts + ts / 2;
    const spawnY = LAYOUT.spawn.tileY * ts + ts / 2;
    this.player = new PlayerController(
      this,
      spawnX,
      spawnY,
      this.initialSettings.playerName || this.initialCharacters.playerDefault.name
    );

    this.physics.add.collider(this.player.sprite, this.mapBuilder.wallGroup);
    this.physics.add.collider(this.player.sprite, this.mapBuilder.furnitureGroup);

    // Spawn all 12 girls
    this.girls = this.initialCharacters.girls.map((girlProfile) => {
      const npc = new GirlNpc(this, girlProfile, this.mapBuilder, (clicked) => {
        if (this.inputLocked) return;
        const dist = Phaser.Math.Distance.Between(
          this.player.sprite.x,
          this.player.sprite.y,
          clicked.sprite.x,
          clicked.sprite.y
        );
        if (dist <= 110) {
          this.openDialogueWith(clicked);
        } else {
          EventBus.emit('toast:show', `走近一点就能和「${clicked.profile.name}」聊天啦～`);
        }
      });
      this.physics.add.collider(npc.sprite, this.mapBuilder.wallGroup);
      this.physics.add.collider(npc.sprite, this.mapBuilder.furnitureGroup);
      return npc;
    });

    // Camera follow
    this.cameras.main.startFollow(this.player.sprite, true, 0.12, 0.12);

    // Warm light halos + Time of Day overlay
    for (const gp of this.mapBuilder.glowPoints) {
      const halo = this.add.image(gp.x, gp.y, 'glow_halo');
      halo.setDepth(9998);
      halo.setBlendMode(Phaser.BlendModes.ADD);
      halo.setScale(1.15);
      this.glowSprites.push(halo);
    }

    this.timeTintOverlay = this.add.rectangle(worldW / 2, worldH / 2, worldW, worldH, 0x000000, 0);
    this.timeTintOverlay.setDepth(9997);
    this.applyTimeOfDay(this.initialSettings.timeOfDay);

    // Ambient particles: sunlit motes in living room + petals in garden
    const garden = LAYOUT.rooms.find((r) => r.id === 'garden');
    if (garden) {
      this.add.particles(0, 0, 'particle_petal', {
        x: { min: garden.x * ts, max: (garden.x + garden.w) * ts },
        y: { min: garden.y * ts, max: (garden.y + garden.h) * ts },
        lifespan: 5500,
        speedX: { min: -14, max: 18 },
        speedY: { min: 10, max: 26 },
        scale: { start: 1.1, end: 0.6 },
        alpha: { start: 0.85, end: 0 },
        frequency: 260,
        quantity: 1
      }).setDepth(9995);
    }

    this.add.particles(0, 0, 'particle_mote', {
      x: { min: 20 * ts, max: 56 * ts },
      y: { min: 17 * ts, max: 35 * ts },
      lifespan: 4200,
      speedX: { min: -6, max: 6 },
      speedY: { min: -8, max: -2 },
      alpha: { start: 0.5, end: 0 },
      frequency: 340,
      quantity: 1
    }).setDepth(9995);

    if (this.input.keyboard) {
      this.interactKeyE = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
      this.interactKeySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
    }

    this.bindEvents();
    this.checkRoomTransition(true);
  }

  private bindEvents(): void {
    this.unsubs.push(
      EventBus.on('game:pause-input', (paused) => {
        this.inputLocked = paused;
        this.player.setInputPaused(paused);
        if (this.input.keyboard) {
          this.input.keyboard.enabled = !paused;
        }
      }),
      EventBus.on('dialogue:trigger-nearby', () => {
        if (!this.inputLocked && this.nearbyGirl) {
          this.openDialogueWith(this.nearbyGirl);
        }
      }),
      EventBus.on('dialogue:closed', ({ girlId }) => {
        if (this.activeGirl && this.activeGirl.profile.id === girlId) {
          this.activeGirl.endTalking();
          this.activeGirl = null;
        }
        this.inputLocked = false;
        this.player.setInputPaused(false);
        if (this.input.keyboard) {
          this.input.keyboard.enabled = true;
        }
      }),
      EventBus.on('settings:updated', (next) => {
        this.player.setPlayerName(next.playerName);
        this.cameras.main.setZoom(next.graphics.zoom || 1.35);
        this.applyTimeOfDay(next.timeOfDay);
      }),
      EventBus.on('time:changed', (tod) => {
        this.applyTimeOfDay(tod);
      }),
      EventBus.on('characters:updated', (chars) => {
        const map = new Map(chars.girls.map((g) => [g.id, g]));
        for (const npc of this.girls) {
          const updated = map.get(npc.profile.id);
          if (updated) npc.updateProfile(updated);
        }
      }),
      EventBus.on('player:teleport-to-girl', ({ girlId }) => {
        const target = this.girls.find((g) => g.profile.id === girlId);
        if (!target) return;
        const pos = this.mapBuilder.getNearestWalkableNear(target.sprite.x, target.sprite.y);
        this.player.teleportTo(pos.x, pos.y);
        this.checkRoomTransition(true);
        EventBus.emit('toast:show', `已来到「${target.profile.name}」身边，按 E 就可以开始聊天！`);
      })
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const unsub of this.unsubs) unsub();
      this.unsubs = [];
    });
  }

  private applyTimeOfDay(tod: TimeOfDay): void {
    if (tod === 'day') {
      this.timeTintOverlay.setFillStyle(0xfff1d6, 0.04);
      for (const h of this.glowSprites) h.setAlpha(0.18);
    } else if (tod === 'dusk') {
      this.timeTintOverlay.setFillStyle(0xd97336, 0.22);
      for (const h of this.glowSprites) h.setAlpha(0.55);
    } else {
      this.timeTintOverlay.setFillStyle(0x141d3b, 0.44);
      for (const h of this.glowSprites) h.setAlpha(0.95);
    }
  }

  private openDialogueWith(girl: GirlNpc): void {
    this.activeGirl = girl;
    girl.beginTalking(this.player.sprite.x);
    this.inputLocked = true;
    this.player.setInputPaused(true);
    if (this.input.keyboard) {
      this.input.keyboard.enabled = false;
    }
    soundEngine.playDialogueOpen();
    EventBus.emit('dialogue:request-open', {
      girl: girl.profile,
      roomId: girl.currentRoomId || this.currentRoomId || 'living_room'
    });
  }

  private checkRoomTransition(silent = false): void {
    const room = this.mapBuilder.getRoomAtWorldPos(this.player.sprite.x, this.player.sprite.y);
    if (room && room.id !== this.currentRoomId) {
      this.currentRoomId = room.id;
      if (!silent) {
        soundEngine.playRoomChime();
      }
      EventBus.emit('room:changed', {
        roomId: room.id,
        name: room.name,
        subtitle: room.subtitle
      });
    }
  }

  update(time: number, delta: number): void {
    this.player.update(time, delta);

    let closest: GirlNpc | null = null;
    let bestDist = 82;

    for (const npc of this.girls) {
      npc.update(time, delta);
      const d = Phaser.Math.Distance.Between(
        this.player.sprite.x,
        this.player.sprite.y,
        npc.sprite.x,
        npc.sprite.y
      );
      if (d < bestDist) {
        bestDist = d;
        closest = npc;
      }
    }

    if (closest !== this.nearbyGirl) {
      this.nearbyGirl?.setHighlighted(false);
      this.nearbyGirl = closest;
      this.nearbyGirl?.setHighlighted(true);
      EventBus.emit('nearby:changed', {
        girl: closest ? closest.profile : null,
        roomId: closest?.currentRoomId || this.currentRoomId || 'living_room'
      });
    }

    if (!this.inputLocked && this.nearbyGirl) {
      const pressedE = this.interactKeyE && Phaser.Input.Keyboard.JustDown(this.interactKeyE);
      const pressedSpace = this.interactKeySpace && Phaser.Input.Keyboard.JustDown(this.interactKeySpace);
      if (pressedE || pressedSpace) {
        this.openDialogueWith(this.nearbyGirl);
      }
    }

    this.checkRoomTransition(false);

    if (time - this.lastMinimapBroadcast > 160) {
      this.lastMinimapBroadcast = time;
      EventBus.emit('minimap:update', {
        playerX: this.player.sprite.x,
        playerY: this.player.sprite.y,
        playerRoomId: this.currentRoomId || 'living_room',
        girls: this.girls.map((g) => ({
          id: g.profile.id,
          name: g.profile.name,
          accentColor: g.profile.accentColor,
          x: g.sprite.x,
          y: g.sprite.y,
          roomId: g.currentRoomId,
          state: g.state
        }))
      });
    }
  }
}
