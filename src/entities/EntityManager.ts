import * as THREE from 'three';
import { distSqXZ } from '../core/Physics';
import type { Bird } from './Bird';
import { CharacterFactory, type EchoRig } from './CharacterFactory';
import type { EnemyBot } from './EnemyBot';
import type { Wildlife } from './Wildlife';
import type { Hero } from './Hero';
import type { SymmetryPlateRuntime } from '../world/LevelLoader';

/**
 * Coordinates Hero, Echo AI companion (1-player mode), Bots, Wildlife, and Symmetry Plates
 * using squared-distance spatial checks.
 */
export class EntityManager {
  public echo: EchoRig | null = null;
  private echoAngle = 0;
  private echoPos = { x: 0, y: 1.2, z: 0 };

  public spawnEcho(parent: THREE.Group, hero: Hero): void {
    this.echo = CharacterFactory.createEcho();
    this.echoPos.x = hero.pos.x - 1.2;
    this.echoPos.y = hero.pos.y + 1.1;
    this.echoPos.z = hero.pos.z - 0.8;
    this.echo.root.position.set(this.echoPos.x, this.echoPos.y, this.echoPos.z);
    parent.add(this.echo.root);
  }

  public updateEcho(
    dt: number,
    elapsed: number,
    hero: Hero,
    plates: SymmetryPlateRuntime[]
  ): void {
    if (!this.echo) return;

    this.echoAngle += dt * 1.4;
    let targetX = hero.pos.x + Math.cos(this.echoAngle) * 1.35;
    let targetY = hero.pos.y + 1.15 + Math.sin(elapsed * 3.2) * 0.14;
    let targetZ = hero.pos.z + Math.sin(this.echoAngle) * 1.35;

    // Auto-step onto second Symmetry Plate when hero steps on first
    if (plates.length >= 2) {
      let heroOnFirst = false;
      for (const p of plates) {
        if (distSqXZ(hero.pos.x, hero.pos.z, p.x, p.z) < 1.1 * 1.1) {
          p.active = true;
          heroOnFirst = true;
        }
      }
      if (heroOnFirst) {
        const second = plates.find((p) => !p.active) ?? plates[1];
        targetX = second.x;
        targetY = second.y + 0.45;
        targetZ = second.z;
        second.active = true;
      }
    }

    const lerpRate = 1 - Math.exp(-5.5 * dt);
    this.echoPos.x += (targetX - this.echoPos.x) * lerpRate;
    this.echoPos.y += (targetY - this.echoPos.y) * lerpRate;
    this.echoPos.z += (targetZ - this.echoPos.z) * lerpRate;
    this.echo.root.position.set(this.echoPos.x, this.echoPos.y, this.echoPos.z);

    // Face movement direction
    this.echo.root.rotation.y = Math.atan2(targetX - this.echoPos.x, targetZ - this.echoPos.z);

    // Tail wave
    for (let i = 0; i < this.echo.tailSegments.length; i++) {
      const seg = this.echo.tailSegments[i];
      seg.position.x = Math.sin(elapsed * 6 - i * 0.7) * 0.06 * (i + 1);
    }
  }

  public updateBotsAndWildlife(
    dt: number,
    hero: Hero,
    bots: EnemyBot[],
    wildlife: Wildlife[],
    onEnemyFire: (x: number, y: number, z: number, dx: number, dz: number) => void
  ): void {
    for (let i = 0; i < bots.length; i++) {
      bots[i].update(dt, hero.pos.x, hero.pos.z, onEnemyFire);
    }
    for (let i = 0; i < wildlife.length; i++) {
      wildlife[i].update(dt);
    }
  }

  public updateBirds(dt: number, hero: Hero, birds: Bird[]): void {
    for (let i = 0; i < birds.length; i++) {
      birds[i].update(dt, hero.pos.x, hero.pos.z);
    }
  }
}
