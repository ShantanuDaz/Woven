import * as THREE from 'three';
import { SceneManager } from './SceneManager';
import { PALETTE } from './Palette';
import { InputManager } from './InputManager';
import { AudioSynth } from './AudioSynth';
import { loadLevelIntoScene, type LoadedLevel } from './LevelLoader';
import { distSqXZ } from './Physics';
import type { LevelDefinition } from './types';
import { Hero } from '../entities/Hero';
import { ProjectilePool } from '../entities/ProjectilePool';
import { useGameStore } from '../store/useGameStore';

export class GameEngine {
  public readonly sceneManager: SceneManager;
  public readonly inputManager: InputManager;
  public readonly audio = new AudioSynth();

  private readonly hero = new Hero();
  private readonly projectiles: ProjectilePool;
  private loadedLevel: LoadedLevel | null = null;
  private currentDef: LevelDefinition | null = null;

  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private elapsed = 0;
  private fpsFrames = 0;
  private fpsTimer = 0;
  private running = false;

  private readonly fixedDt = 1 / 60;

  constructor(canvas: HTMLCanvasElement) {
    this.sceneManager = new SceneManager(canvas);
    this.inputManager = new InputManager(canvas, this.sceneManager);
    this.projectiles = new ProjectilePool(this.sceneManager.scene, 48);
  }

  public loadLevel(def: LevelDefinition): void {
    this.currentDef = def;
    this.sceneManager.clearLevel();
    this.projectiles.clearAll();
    this.sceneManager.applyBiome(def.biome);

    this.loadedLevel = loadLevelIntoScene(def, this.sceneManager.levelGroup);

    const profile = useGameStore.getState().profile;
    this.hero.applyProfile(profile);
    this.audio.setMuted(profile.audioMuted);

    this.sceneManager.levelGroup.add(this.hero.group);
    this.sceneManager.levelGroup.add(this.hero.shadow);
    this.hero.spawnAt(def.spawn);
    this.sceneManager.snapCamera(def.spawn.x, def.spawn.y, def.spawn.z);

    useGameStore.getState().setLevelStats({
      levelName: def.name,
      levelSubtitle: def.subtitle,
      shardsTotal: def.collectibles.length,
      botsTotal: def.enemies.length,
      animalsTotal: def.wildlife.length,
    });
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  public restartLevel(): void {
    if (this.currentDef) {
      this.loadLevel(this.currentDef);
    }
  }

  public resize(width: number, height: number): void {
    this.sceneManager.resize(width, height);
  }

  private readonly loop = (now: number): void => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this.loop);

    const frameDt = Math.min(0.1, (now - this.lastTime) / 1000);
    this.lastTime = now;
    this.accumulator += frameDt;

    // FPS counter update every 0.5s
    this.fpsFrames += 1;
    this.fpsTimer += frameDt;
    if (this.fpsTimer >= 0.5) {
      useGameStore.getState().setFps(Math.round(this.fpsFrames / this.fpsTimer));
      this.fpsFrames = 0;
      this.fpsTimer = 0;
    }

    while (this.accumulator >= this.fixedDt) {
      this.fixedUpdate(this.fixedDt);
      this.accumulator -= this.fixedDt;
    }

    this.sceneManager.render();
  };

  private fixedUpdate(dt: number): void {
    if (!this.loadedLevel) return;
    this.elapsed += dt;
    const store = useGameStore.getState();

    // Update gentle floating island bobbing + wind sway + golden spores
    this.loadedLevel.windUniform.value = this.elapsed;
    const sporeAttr = this.loadedLevel.sporesGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < sporeAttr.count; i++) {
      let sy = sporeAttr.getY(i) + dt * 0.42;
      if (sy > 7.5) sy = -1;
      sporeAttr.setY(i, sy);
    }
    sporeAttr.needsUpdate = true;

    for (let i = 0; i < this.loadedLevel.platforms.length; i++) {
      const p = this.loadedLevel.platforms[i];
      if (p.floating && p.bobAmplitude) {
        p.currentY =
          p.baseY + Math.sin(this.elapsed * (p.bobSpeed ?? 1.2) + p.phase) * p.bobAmplitude;
        this.loadedLevel.platformMeshes[i].position.y = p.currentY;
      }
    }

    // Rotate ambient crystals & drift clouds gently below islands
    for (const c of this.loadedLevel.crystals) {
      c.rotation.y += 1.4 * dt;
    }
    for (let i = 0; i < this.loadedLevel.clouds.length; i++) {
      const cg = this.loadedLevel.clouds[i];
      cg.position.x += (0.22 + (i % 2) * 0.1) * dt;
      if (cg.position.x > 24) cg.position.x = -24;
    }

    // Sample input (freeze movement if reading a tablet)
    const input = this.inputManager.sample(this.hero.pos.y);

    if (store.activeTablet) {
      if (input.interactPressed || input.jumpPressed) {
        store.setActiveTablet(null);
      }
    } else {
      this.hero.update(
        dt,
        input,
        this.loadedLevel.platforms,
        () => {
          this.audio.unlock();
          this.audio.playJump();
        },
        () => {
          this.audio.unlock();
          this.audio.playDodge();
        },
        (x, y, z, dirX, dirZ) => {
          this.audio.unlock();
          this.audio.playSeverCast();
          this.projectiles.spawn(x, y, z, dirX, dirZ, 16, false);
        }
      );
    }

    // Update projectiles & check collisions
    this.projectiles.update(dt);
    const activeProjectiles = this.projectiles.getActive();
    for (let i = 0; i < activeProjectiles.length; i++) {
      const proj = activeProjectiles[i];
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
            store.setHp(this.hero.hp);
          }
        }
      } else {
        // Hero Mind Sever hits Sentry Bots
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
              store.incrementBotsCalmed();
            }
            break;
          }
        }
        // Hero Mind Sever frees collared Wildlife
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
                store.incrementAnimalsFreed();
              }
              break;
            }
          }
        }
        if (consumed) {
          this.projectiles.spawnImpactSparks(proj.x, proj.y, proj.z, PALETTE.HERO1_CORE, 7);
          proj.active = false;
          proj.mesh.visible = false;
        }
      }
    }

    // Update Sentry Bots
    for (const bot of this.loadedLevel.enemies) {
      bot.update(dt, this.hero.pos.x, this.hero.pos.z, (x, y, z, dx, dz) => {
        this.projectiles.spawn(x, y, z, dx, dz, 7.5, true);
      });
    }

    // Update Wildlife
    for (const animal of this.loadedLevel.wildlife) {
      animal.update(dt);
    }

    // Collectibles
    for (const item of this.loadedLevel.collectibles) {
      if (item.collected) continue;
      item.mesh.rotation.y += 2.2 * dt;
      item.mesh.position.y = item.baseY + Math.sin(this.elapsed * 3 + item.x) * 0.14;
      if (
        Math.abs(this.hero.pos.y + 0.6 - item.baseY) < 1.4 &&
        distSqXZ(this.hero.pos.x, this.hero.pos.z, item.x, item.z) < 0.9
      ) {
        item.collected = true;
        item.mesh.visible = false;
        this.audio.unlock();
        this.audio.playShardPickup();
        store.incrementShards();
      }
    }

    // World Tablets proximity & floating [E] badge
    let nearbyLabel: string | null = null;
    for (const tab of this.loadedLevel.tablets) {
      const near =
        Math.abs(this.hero.pos.y - tab.y) < 1.2 &&
        distSqXZ(this.hero.pos.x, this.hero.pos.z, tab.x, tab.z) < 2.2 * 2.2;
      tab.promptBadge.visible = near && !store.activeTablet;
      if (near) {
        tab.promptBadge.rotation.y += 2.6 * dt;
        tab.promptBadge.position.y = 2.05 + Math.sin(this.elapsed * 4) * 0.08;
        nearbyLabel = 'Read Archive (E)';
        if (input.interactPressed && !store.activeTablet) {
          this.audio.unlock();
          this.audio.playShardPickup();
          store.setActiveTablet({ title: tab.title, lines: tab.lines });
        }
        break;
      }
    }

    // Aether Exit Portal unlock (when all shards collected) & completion check
    const portal = this.loadedLevel.exitPortal;
    if (!portal.unlocked && store.shardsCollected >= store.shardsTotal && store.shardsTotal > 0) {
      portal.unlocked = true;
      portal.ringMat.color.setHex(PALETTE.HERO1_CORE);
      portal.ringMat.emissiveIntensity = 1.8;
      portal.coreMesh.visible = true;
      this.audio.playBotCalmed();
    }
    if (portal.unlocked) {
      portal.coreMesh.rotation.y += 2.0 * dt;
      if (
        Math.abs(this.hero.pos.y - portal.y) < 1.4 &&
        distSqXZ(this.hero.pos.x, this.hero.pos.z, portal.x, portal.z) < 1.35 * 1.35
      ) {
        if (this.currentDef) {
          void store.completeCurrentLevel(this.currentDef.id, this.currentDef.name);
        }
      }
    }

    if (store.nearbyInteractLabel !== nearbyLabel) {
      store.setNearbyInteractLabel(nearbyLabel);
    }

    // Smooth camera follow
    this.sceneManager.updateCamera(
      this.hero.pos.x,
      this.hero.pos.y,
      this.hero.pos.z,
      dt
    );
  }

  public dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.inputManager.dispose();
    this.sceneManager.dispose();
  }
}
