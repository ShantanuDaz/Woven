import * as THREE from 'three';
import { Engine } from './Engine';
import { EventBus } from './EventBus';
import { GameLoop } from './GameLoop';
import { InputManager } from './InputManager';
import { COOP_CLOAK_ACCENTS, PALETTE, REGION_PALETTES } from './Palette';
import { distSqXZ } from './Physics';
import type { HeroConfig, LevelDefinition } from './types';
import { SoundSynth } from '../audio/SoundSynth';
import { ProjectilePool } from '../combat/ProjectilePool';
import { EntityManager } from '../entities/EntityManager';
import { Hero } from '../entities/Hero';
import { TetherSystem } from '../entities/TetherSystem';
import { MaterialLibrary } from '../graphics/MaterialLibrary';
import { ParticleSystem } from '../graphics/ParticleSystem';
import { useGameStore } from '../state/useGameStore';
import { LevelLoader, type LevelHooks, type LoadedLevel } from '../world/LevelLoader';
import { sunlitPiazzaConfig } from '../regions/01_europe/01_sunlit_plaza/level.config';
import { sunlitPiazzaHooks } from '../regions/01_europe/01_sunlit_plaza/level.hooks';

const LOCKED_INPUT = {
  moveX: 0,
  moveZ: 0,
  aimX: 0,
  aimZ: 0,
  hasPointerAim: false,
  jumpPressed: false,
  dodgePressed: false,
  firePressed: false,
  interactPressed: false,
};

export class WovenGame {
  public readonly engine: Engine;
  public readonly inputManager: InputManager;
  public readonly audio = new SoundSynth();

  private readonly loop: GameLoop;
  private readonly hero = new Hero();
  private readonly entityManager = new EntityManager();
  private readonly tether = new TetherSystem(10);
  private readonly projectiles: ProjectilePool;
  private readonly particles = new ParticleSystem(70, 48);

  private loadedLevel: LoadedLevel | null = null;
  private currentDef: LevelDefinition | null = null;
  private currentHooks?: LevelHooks;
  private elapsed = 0;
  private hitStopTimer = 0;
  private lobbyMode = true;
  private awaitingDiveComplete = false;
  private inputLocked = false;
  private logRenderStatsOnce = false;
  private readonly remotePlayers = new Map<string, Hero>();

  constructor(canvas: HTMLCanvasElement) {
    this.engine = new Engine(canvas);
    this.inputManager = new InputManager(canvas, this.engine);
    this.projectiles = new ProjectilePool(this.engine.scene, 50);
    this.engine.scene.add(this.particles.group);
    this.engine.scene.add(this.tether.line);

    EventBus.on('PLAYER_INPUT_LOCKED', ({ locked }) => {
      this.inputLocked = locked;
    });
    EventBus.on('STORY_BANNER_SHOW', ({ active, step }) => {
      if (active) {
        this.audio.unlock();
        this.audio.playStoryChime(step ?? 0);
      }
    });
    EventBus.on('TUTORIAL_KEY_PRESSED', ({ stepIndex }) => {
      this.audio.unlock();
      this.audio.playOnboardingChime(stepIndex ?? 0);
    });

    this.loop = new GameLoop(
      (dt) => this.fixedUpdate(dt),
      () => {
        this.engine.render();
        if (this.logRenderStatsOnce) {
          this.logRenderStatsOnce = false;
          const { calls, triangles } = this.engine.renderer.info.render;
          console.info(`[Woven] Render stats — draw calls: ${calls}, triangles: ${triangles}`);
        }
      }
    );
  }

  public loadLevel(def: LevelDefinition, hooks?: LevelHooks): void {
    this.currentDef = def;
    this.currentHooks = hooks;
    this.logRenderStatsOnce = true;
    this.engine.clearLevel();
    this.projectiles.clearAll();
    const regionPalette = REGION_PALETTES[def.regionId] ?? REGION_PALETTES['01_europe'];
    MaterialLibrary.applyRegionPalette(regionPalette);
    this.engine.applyBiome(def.biome);

    this.loadedLevel = LevelLoader.load(def, this.engine.levelGroup);

    const profile = useGameStore.getState().profile;
    this.hero.applyProfile(profile);
    this.audio.setMuted(profile.audioMuted);

    this.engine.levelGroup.add(this.hero.group);
    this.engine.levelGroup.add(this.hero.shadow);
    this.hero.spawnAt(def.spawn);

    // 1-player mode spawns Echo & connects Psychic Tether
    this.entityManager.spawnEcho(this.engine.levelGroup, this.hero);
    const anchors: THREE.Object3D[] = [this.hero.getChestCrystal()];
    if (this.entityManager.echo) {
      anchors.push(this.entityManager.echo.crystalAnchor);
    }
    this.tether.setAnchors(anchors);

    if (this.lobbyMode) {
      this.engine.snapLobbyCamera(def.spawn.x, def.spawn.y, def.spawn.z);
    } else {
      this.engine.snapCamera(def.spawn.x, def.spawn.y, def.spawn.z);
      this.currentHooks?.onEnter?.(this.loadedLevel);
    }

    EventBus.emit('LEVEL_STATS', {
      levelId: def.id,
      levelName: def.name,
      levelSubtitle: def.subtitle,
      shardsTotal: def.collectibles.length,
      botsTotal: def.enemies.length,
      animalsTotal: def.wildlife.length,
    });
  }

  public setLobbyMode(active: boolean): void {
    this.lobbyMode = active;
  }

  public beginJourney(): void {
    this.lobbyMode = false;
    this.awaitingDiveComplete = true;
    if (this.currentDef) {
      EventBus.emit('LEVEL_STATS', {
        levelId: this.currentDef.id,
        levelName: this.currentDef.name,
        levelSubtitle: this.currentDef.subtitle,
        shardsTotal: this.currentDef.collectibles.length,
        botsTotal: this.currentDef.enemies.length,
        animalsTotal: this.currentDef.wildlife.length,
      });
    }
  }

  public refreshHeroProfile(): void {
    const profile = useGameStore.getState().profile;
    this.hero.applyProfile(profile, 0);
    this.audio.setMuted(profile.audioMuted);
  }

  public spawnLobbyGuest(peerId: string, config?: Partial<HeroConfig>): void {
    if (!this.currentDef || this.remotePlayers.has(peerId)) return;
    const slot = this.remotePlayers.size + 1;
    const guest = new Hero({
      id: peerId,
      name: config?.name || `Traveler ${slot + 1}`,
      resonanceColor: config?.resonanceColor || '#2EE6D6',
      cloakColor: config?.cloakColor || COOP_CLOAK_ACCENTS[slot % COOP_CLOAK_ACCENTS.length],
      playerIndex: slot,
      outfitType: config?.outfitType || 'Poncho',
      headStyle: config?.headStyle || 'Hood',
      weaponConduit: config?.weaponConduit || 'Staff',
    });
    const angle = (slot / 5) * Math.PI * 1.2 + 0.6;
    guest.spawnAt({
      x: this.currentDef.spawn.x + Math.cos(angle) * 1.8,
      y: this.currentDef.spawn.y,
      z: this.currentDef.spawn.z + Math.sin(angle) * 1.4,
    });
    this.engine.levelGroup.add(guest.group);
    this.engine.levelGroup.add(guest.shadow);
    this.remotePlayers.set(peerId, guest);
    EventBus.emit('PARTY_SIZE_CHANGED', { partySize: 1 + this.remotePlayers.size });
  }

  public removeLobbyGuest(peerId: string): void {
    const guest = this.remotePlayers.get(peerId);
    if (!guest) return;
    this.engine.levelGroup.remove(guest.group);
    this.engine.levelGroup.remove(guest.shadow);
    this.remotePlayers.delete(peerId);
    EventBus.emit('PARTY_SIZE_CHANGED', { partySize: 1 + this.remotePlayers.size });
  }

  public start(): void {
    this.loop.start();
  }

  public restartLevel(): void {
    if (this.currentDef) {
      this.loadLevel(this.currentDef, this.currentHooks);
    }
  }

  public resize(width: number, height: number): void {
    this.engine.resize(width, height);
  }

  private fixedUpdate(dt: number): void {
    if (!this.loadedLevel) return;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer -= dt;
      this.particles.update(dt);
      return;
    }
    this.elapsed += dt;
    const store = useGameStore.getState();

    this.loadedLevel.windUniform.value = this.elapsed;
    this.loadedLevel.heroPosUniform.value.set(this.hero.pos.x, this.hero.pos.y, this.hero.pos.z);
    this.particles.update(dt);

    for (let i = 0; i < this.loadedLevel.platforms.length; i++) {
      const p = this.loadedLevel.platforms[i];
      if (p.floating && p.bobAmplitude) {
        p.currentY =
          p.baseY + Math.sin(this.elapsed * (p.bobSpeed ?? 1.2) + p.phase) * p.bobAmplitude;
        this.loadedLevel.platformMeshes[i].position.y = p.currentY;
      }
    }

    for (let i = 0; i < this.loadedLevel.crystals.length; i++) {
      this.loadedLevel.crystals[i].rotation.y += 1.4 * dt;
    }

    if (this.lobbyMode) {
      this.entityManager.updateEcho(dt, this.elapsed, this.hero, this.loadedLevel.symmetryPlates);
      this.entityManager.updateBirds(dt, this.hero, this.loadedLevel.birds);
      this.tether.update();
      this.engine.updateLobbyCamera(this.elapsed, this.hero.pos.x, this.hero.pos.y, this.hero.pos.z);
      return;
    }

    const input = this.inputLocked
      ? LOCKED_INPUT
      : this.inputManager.sample(this.hero.pos.y);

    if (store.activeTablet) {
      if (input.interactPressed || input.jumpPressed) {
        EventBus.emit('TABLET_CLOSE');
      }
    } else if (this.inputLocked) {
      this.hero.update(
        dt,
        LOCKED_INPUT,
        this.loadedLevel.platforms,
        () => {},
        () => {},
        () => {}
      );
    } else {
      const pressedMoves = this.inputManager.getPressedMoveKeys();
      for (let i = 0; i < pressedMoves.length; i++) {
        EventBus.emit('INPUT_ACTION', { action: pressedMoves[i] });
      }
      this.hero.update(
        dt,
        input,
        this.loadedLevel.platforms,
        () => {
          this.audio.unlock();
          this.audio.playJump();
          EventBus.emit('INPUT_ACTION', { action: 'JUMP' });
        },
        () => {
          this.audio.unlock();
          this.audio.playDodge();
          EventBus.emit('INPUT_ACTION', { action: 'DASH' });
        },
        (x, y, z, dirX, dirZ) => {
          this.audio.unlock();
          this.audio.playSeverCast();
          this.projectiles.spawn(x, y, z, dirX, dirZ, 16, false);
          EventBus.emit('INPUT_ACTION', { action: 'SEVER' });
        }
      );

      if (this.hero.justLanded) {
        this.hero.justLanded = false;
        this.particles.spawnDustPuff(this.hero.pos.x, this.hero.pos.y, this.hero.pos.z, 5);
      } else if (this.hero.justStepped) {
        this.hero.justStepped = false;
        this.particles.spawnDustPuff(this.hero.pos.x, this.hero.pos.y, this.hero.pos.z, 2);
      }
    }

    this.entityManager.updateEcho(dt, this.elapsed, this.hero, this.loadedLevel.symmetryPlates);
    this.tether.update();
    this.currentHooks?.onUpdate?.(dt, this.elapsed, this.loadedLevel);

    this.projectiles.update(dt);
    this.resolveProjectileHits(store.hp);

    this.entityManager.updateBotsAndWildlife(
      dt,
      this.hero,
      this.loadedLevel.enemies,
      this.loadedLevel.wildlife,
      (x, y, z, dx, dz) => {
        this.projectiles.spawn(x, y, z, dx, dz, 7.5, true);
      }
    );
    this.entityManager.updateBirds(dt, this.hero, this.loadedLevel.birds);

    this.updateCollectiblesAndTablets(input.interactPressed, store.activeTablet !== null);
    this.updateExitPortal(store.shardsCollected, store.shardsTotal);

    this.engine.updateCamera(this.hero.pos.x, this.hero.pos.y, this.hero.pos.z, dt);
    if (this.awaitingDiveComplete && this.engine.isCameraDiveComplete()) {
      this.awaitingDiveComplete = false;
      EventBus.emit('GAMEPLAY_STARTED');
      this.currentHooks?.onEnter?.(this.loadedLevel);
    }
  }

  private resolveProjectileHits(_hp: number): void {
    if (!this.loadedLevel) return;
    const active = this.projectiles.getActive();
    for (let i = 0; i < active.length; i++) {
      const proj = active[i];
      if (!proj.active) continue;

      if (proj.isEnemy) {
        if (
          Math.abs(proj.y - (this.hero.pos.y + 0.8)) < 1.1 &&
          distSqXZ(proj.x, proj.z, this.hero.pos.x, this.hero.pos.z) < 0.45
        ) {
          proj.active = false;
          proj.mesh.visible = false;
          if (this.hero.takeDamage(1)) {
            this.audio.playHit();
            EventBus.emit('HERO_DAMAGED', { hp: this.hero.hp, maxHp: this.hero.maxHp });
          }
        }
        continue;
      }

      let consumed = false;
      for (const bot of this.loadedLevel.enemies) {
        if (
          !bot.calmed &&
          Math.abs(proj.y - (bot.y + 0.85)) < 1.3 &&
          distSqXZ(proj.x, proj.z, bot.x, bot.z) < 0.75
        ) {
          consumed = true;
          if (bot.hitBySever()) {
            this.audio.playBotCalmed();
            EventBus.emit('ENTITY_SEVERED', { id: bot.id, kind: 'bot' });
          }
          break;
        }
      }

      if (!consumed) {
        for (const animal of this.loadedLevel.wildlife) {
          if (
            !animal.freed &&
            Math.abs(proj.y - (animal.y + 0.5)) < 1.3 &&
            distSqXZ(proj.x, proj.z, animal.x, animal.z) < 0.7
          ) {
            consumed = true;
            if (animal.hitBySever()) {
              this.audio.playAnimalFreed();
              EventBus.emit('ENTITY_SEVERED', { id: animal.id, kind: 'wildlife' });
            }
            break;
          }
        }
      }

      if (consumed) {
        this.particles.spawnSeverSparks(proj.x, proj.y, proj.z, 10);
        this.particles.spawnShockwave(proj.x, proj.y - 0.6, proj.z, PALETTE.RESONANCE_CYAN);
        this.hitStopTimer = 0.04; // Crisp 40ms hit-stop on sever
        proj.active = false;
        proj.mesh.visible = false;
      }
    }
  }

  private updateCollectiblesAndTablets(interactPressed: boolean, hasActiveTablet: boolean): void {
    if (!this.loadedLevel) return;
    const store = useGameStore.getState();

    for (const item of this.loadedLevel.collectibles) {
      if (item.collected) continue;
      item.mesh.rotation.y += 2.2 * dtPlaceholder();
      item.mesh.position.y = item.baseY + Math.sin(this.elapsed * 3 + item.x) * 0.14;
      if (
        Math.abs(this.hero.pos.y + 0.6 - item.baseY) < 1.4 &&
        distSqXZ(this.hero.pos.x, this.hero.pos.z, item.x, item.z) < 0.9
      ) {
        item.collected = true;
        item.mesh.visible = false;
        this.audio.unlock();
        this.audio.playShardPickup();
        EventBus.emit('SHARD_COLLECTED', {
          id: item.id,
          collected: store.shardsCollected + 1,
          total: store.shardsTotal,
        });
      }
    }

    let nearbyLabel: string | null = null;
    for (const tab of this.loadedLevel.tablets) {
      const near =
        Math.abs(this.hero.pos.y - tab.y) < 1.2 &&
        distSqXZ(this.hero.pos.x, this.hero.pos.z, tab.x, tab.z) < 2.2 * 2.2;
      tab.promptBadge.visible = near && !hasActiveTablet;
      if (near) {
        tab.promptBadge.rotation.y += 2.6 * dtPlaceholder();
        tab.promptBadge.position.y = 2.05 + Math.sin(this.elapsed * 4) * 0.08;
        nearbyLabel = 'Read Archive (E)';
        if (interactPressed && !hasActiveTablet) {
          this.audio.unlock();
          this.audio.playShardPickup();
          EventBus.emit('TABLET_OPEN', { id: tab.id, title: tab.title, lines: tab.lines });
        }
        break;
      }
    }

    if (store.nearbyInteractLabel !== nearbyLabel) {
      EventBus.emit('INTERACT_PROMPT', { label: nearbyLabel });
    }
  }

  private updateExitPortal(shardsCollected: number, shardsTotal: number): void {
    if (!this.loadedLevel) return;
    const portal = this.loadedLevel.exitPortal;
    const plates = this.loadedLevel.symmetryPlates;
    const allPlatesActive = plates.length > 0 && plates.every((p) => p.active);
    const shouldUnlock =
      (shardsTotal > 0 && shardsCollected >= shardsTotal) ||
      (shardsTotal === 0 && allPlatesActive);

    if (!portal.unlocked && shouldUnlock) {
      portal.unlocked = true;
      portal.ringMat.color.setHex(PALETTE.HERO1_CORE);
      portal.ringMat.emissiveIntensity = 1.8;
      portal.coreMesh.visible = true;
      this.audio.playBotCalmed();
      if (this.currentDef) {
        EventBus.emit('KEY_UNLOCKED', { levelId: this.currentDef.id });
      }
    }
    if (portal.unlocked) {
      portal.coreMesh.rotation.y += 2.0 * dtPlaceholder();
      if (
        Math.abs(this.hero.pos.y - portal.y) < 1.4 &&
        distSqXZ(this.hero.pos.x, this.hero.pos.z, portal.x, portal.z) < 1.35 * 1.35
      ) {
        if (this.currentDef) {
          const completedId = this.currentDef.id;
          this.currentHooks?.onComplete?.(this.loadedLevel);
          EventBus.emit('LEVEL_COMPLETE', {
            levelId: completedId,
            levelName: this.currentDef.name,
          });
          if (completedId === '00_awakening_ridge') {
            this.loadLevel(sunlitPiazzaConfig, sunlitPiazzaHooks);
          }
        }
      }
    }
  }

  public dispose(): void {
    this.loop.stop();
    this.inputManager.dispose();
    this.engine.dispose();
  }
}

function dtPlaceholder(): number {
  return 1 / 60;
}
