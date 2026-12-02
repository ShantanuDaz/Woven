import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAdditiveHalo, createBlobShadow } from '../engine/SceneManager';
import { PALETTE } from '../engine/Palette';
import type { WildlifeSpawnDef } from '../engine/types';

export class Wildlife {
  public readonly id: string;
  public readonly group = new THREE.Group();
  public readonly shadow: THREE.Mesh;

  public x: number;
  public y: number;
  public z: number;
  public readonly radius = 0.5;
  public freed = false;

  private readonly originX: number;
  private readonly originZ: number;
  private readonly collar: THREE.Mesh;
  private readonly collarHalo: THREE.Mesh;
  private hopPhase = Math.random() * Math.PI * 2;
  private wanderAngle = Math.random() * Math.PI * 2;

  constructor(def: WildlifeSpawnDef) {
    this.id = def.id;
    this.x = def.x;
    this.y = def.y;
    this.z = def.z;
    this.originX = def.x;
    this.originZ = def.z;

    const furColor = def.kind === 'fox' ? PALETTE.TERRACOTTA : PALETTE.WOOD_WARM;
    const furMat = new THREE.MeshStandardMaterial({
      color: furColor,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    const creamMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STONE_SUNLIT,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });

    const body = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.36, 0.65, 2, 0.06), furMat);
    body.position.y = 0.32;
    body.castShadow = body.receiveShadow = true;
    this.group.add(body);

    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), furMat);
    head.position.set(0, 0.54, 0.32);
    head.castShadow = true;
    this.group.add(head);

    const earL = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), creamMat);
    earL.position.set(-0.11, 0.75, 0.3);
    this.group.add(earL);

    const earR = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), creamMat);
    earR.position.set(0.11, 0.75, 0.3);
    this.group.add(earR);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 8), furMat);
    tail.position.set(0, 0.42, -0.45);
    tail.rotation.x = -0.9;
    tail.castShadow = true;
    this.group.add(tail);

    // Corrupted Static Violet Collar (selective bloom > 1.5)
    const collarMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STATIC_VIOLET,
      emissive: PALETTE.STATIC_VIOLET,
      emissiveIntensity: 1.85,
      roughness: 0.25,
    });
    this.collar = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 8, 16), collarMat);
    this.collar.position.set(0, 0.48, 0.22);
    this.collar.rotation.x = Math.PI / 3;
    this.group.add(this.collar);

    this.collarHalo = createAdditiveHalo(PALETTE.STATIC_VIOLET, 0.32, 0.32);
    this.collarHalo.position.copy(this.collar.position);
    this.group.add(this.collarHalo);

    this.group.position.set(this.x, this.y, this.z);
    this.shadow = createBlobShadow(0.45, 0.22);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
    this.shadow.visible = false;
  }

  public hitBySever(): boolean {
    if (this.freed) return false;
    this.freed = true;
    this.collar.visible = false;
    this.collarHalo.visible = false;
    return true;
  }

  public update(dt: number): void {
    this.hopPhase += dt * (this.freed ? 7 : 3);

    if (!this.freed) {
      this.group.rotation.y += Math.sin(this.hopPhase) * 0.02;
      this.collarHalo.scale.setScalar(1 + Math.sin(this.hopPhase * 2) * 0.15);
      return;
    }

    this.wanderAngle += dt * 0.6;
    const tx = this.originX + Math.cos(this.wanderAngle) * 2.1;
    const tz = this.originZ + Math.sin(this.wanderAngle) * 2.1;
    const dx = tx - this.x;
    const dz = tz - this.z;
    this.x += dx * Math.min(1, 1.8 * dt);
    this.z += dz * Math.min(1, 1.8 * dt);

    const hopY = Math.abs(Math.sin(this.hopPhase)) * 0.28;
    this.group.position.set(this.x, this.y + hopY, this.z);
    this.group.rotation.y = Math.atan2(dx, dz);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
    this.shadow.scale.setScalar(Math.max(0.6, 1 - hopY * 0.4));
  }
}
