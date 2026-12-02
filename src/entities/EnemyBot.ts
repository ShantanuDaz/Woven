import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAdditiveHalo, createBlobShadow } from '../engine/SceneManager';
import { PALETTE } from '../engine/Palette';
import { distSqXZ } from '../engine/Physics';
import type { EnemySpawnDef } from '../engine/types';

export class EnemyBot {
  public readonly id: string;
  public readonly group = new THREE.Group();
  public readonly shadow: THREE.Mesh;

  public x: number;
  public y: number;
  public z: number;
  public readonly radius = 0.55;
  public calmed = false;

  private readonly originX: number;
  private readonly originZ: number;
  private readonly patrolRadius: number;
  private angle = Math.random() * Math.PI * 2;
  private fireTimer = 1.2 + Math.random();
  private hp = 2;

  private readonly eyeMat: THREE.MeshStandardMaterial;
  private readonly halo: THREE.Mesh;
  private readonly bodyMesh: THREE.Group;

  constructor(def: EnemySpawnDef) {
    this.id = def.id;
    this.x = def.x;
    this.y = def.y;
    this.z = def.z;
    this.originX = def.x;
    this.originZ = def.z;
    this.patrolRadius = def.patrolRadius;

    this.bodyMesh = new THREE.Group();
    const shellMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STONE_SLATE,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STATIC_VIOLET,
      roughness: 0.65,
      metalness: 0.05,
      flatShading: false,
    });
    this.eyeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STATIC_EYE,
      emissive: PALETTE.STATIC_EYE,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });

    // Compound silhouette: chassis + collar ring + rounded visor + antenna fin
    const chassis = new THREE.Mesh(new THREE.SphereGeometry(0.46, 12, 10), shellMat);
    chassis.position.y = 0.85;
    chassis.castShadow = chassis.receiveShadow = true;
    this.bodyMesh.add(chassis);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.06, 8, 16), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.72;
    collar.castShadow = true;
    this.bodyMesh.add(collar);

    const visor = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.18, 0.24, 2, 0.06), this.eyeMat);
    visor.position.set(0, 0.9, 0.36);
    this.bodyMesh.add(visor);

    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.36, 6), trimMat);
    fin.position.set(0, 1.38, -0.08);
    fin.rotation.x = -0.25;
    fin.castShadow = true;
    this.bodyMesh.add(fin);

    // Twin angular stabilizer wings for instant drone silhouette readability
    const wingGeo = new RoundedBoxGeometry(0.22, 0.42, 0.36, 2, 0.06);
    const wingL = new THREE.Mesh(wingGeo, shellMat);
    wingL.position.set(-0.56, 0.92, -0.05);
    wingL.rotation.z = 0.25;
    wingL.castShadow = true;
    const wingR = new THREE.Mesh(wingGeo, shellMat);
    wingR.position.set(0.56, 0.92, -0.05);
    wingR.rotation.z = -0.25;
    wingR.castShadow = true;
    this.bodyMesh.add(wingL, wingR);

    this.halo = createAdditiveHalo(PALETTE.STATIC_EYE, 0.38, 0.28);
    this.halo.position.copy(visor.position);
    this.bodyMesh.add(this.halo);

    this.group.add(this.bodyMesh);
    this.group.position.set(this.x, this.y, this.z);

    this.shadow = createBlobShadow(0.6, 0.22);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
    this.shadow.visible = false;
  }

  public hitBySever(): boolean {
    if (this.calmed) return false;
    this.hp -= 1;
    if (this.hp <= 0) {
      this.calmed = true;
      // Non-lethal shutdown: shifts to peaceful dormant cyan sleep mode
      this.eyeMat.color.setHex(PALETTE.HERO1_ACCENT);
      this.eyeMat.emissive.setHex(PALETTE.HERO1_CORE);
      this.eyeMat.emissiveIntensity = 0.7;
      (this.halo.material as THREE.MeshBasicMaterial).color.setHex(PALETTE.HERO1_ACCENT);
      return true;
    }
    return false;
  }

  public update(
    dt: number,
    heroX: number,
    heroZ: number,
    onFire: (x: number, y: number, z: number, dirX: number, dirZ: number) => void
  ): void {
    if (this.calmed) {
      this.bodyMesh.position.y += (-0.32 - this.bodyMesh.position.y) * Math.min(1, 5 * dt);
      this.bodyMesh.rotation.x += (0.25 - this.bodyMesh.rotation.x) * Math.min(1, 5 * dt);
      return;
    }

    const dSq = distSqXZ(this.x, this.z, heroX, heroZ);
    if (dSq < 12 * 12) {
      const dx = heroX - this.x;
      const dz = heroZ - this.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      this.group.rotation.y = Math.atan2(dx, dz);

      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fireTimer = 1.9;
        onFire(this.x, this.y + 0.85, this.z, dx / dist, dz / dist);
      }
    } else {
      this.angle += dt * 0.85;
      const targetX = this.originX + Math.cos(this.angle) * this.patrolRadius;
      const targetZ = this.originZ + Math.sin(this.angle) * this.patrolRadius;
      const dx = targetX - this.x;
      const dz = targetZ - this.z;
      this.x += dx * Math.min(1, 2.5 * dt);
      this.z += dz * Math.min(1, 2.5 * dt);
      this.group.rotation.y = Math.atan2(dx, dz);
    }

    this.bodyMesh.position.y = Math.sin(this.angle * 3) * 0.1;
    this.group.position.set(this.x, this.y, this.z);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
  }
}
