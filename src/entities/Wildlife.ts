import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAdditiveHalo, createBlobShadow } from '../core/Engine';
import { PALETTE } from '../core/Palette';
import { GeometryCache } from '../graphics/GeometryCache';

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
  private readonly legs: THREE.Mesh[] = [];
  private hopPhase = Math.random() * Math.PI * 2;
  private wanderAngle = Math.random() * Math.PI * 2;

  constructor(id: string, kind: 'fox' | 'deer', x: number, y: number, z: number) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.z = z;
    this.originX = x;
    this.originZ = z;

    const furColor = kind === 'fox' ? 0xd9783b : 0xd4a373;
    const furMat = new THREE.MeshStandardMaterial({
      color: furColor,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });
    const creamMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STONE_SUNLIT,
      roughness: 0.85,
      metalness: 0.0,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.DARK_SLATE,
      roughness: 0.45,
    });

    const bodyGeo = GeometryCache.getOrCreate(
      'wildlife:body',
      () => new RoundedBoxGeometry(0.44, 0.34, 0.62, 2, 0.09)
    );
    const body = new THREE.Mesh(bodyGeo, furMat);
    body.position.y = 0.36;
    body.castShadow = body.receiveShadow = true;
    this.group.add(body);

    // 4 capsule legs
    const legGeo = GeometryCache.getOrCreate(
      'wildlife:leg',
      () => new THREE.CapsuleGeometry(0.045, 0.18, 6, 10)
    );
    const legOffsets: Array<[number, number]> = [
      [-0.14, 0.2],
      [0.14, 0.2],
      [-0.14, -0.2],
      [0.14, -0.2],
    ];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, 0.15, lz);
      leg.castShadow = true;
      this.group.add(leg);
      this.legs.push(leg);
    }

    // Soft rounded-cuboid head
    const headGeo = GeometryCache.getOrCreate(
      'wildlife:head',
      () => new RoundedBoxGeometry(0.34, 0.3, 0.34, 2, 0.09)
    );
    const head = new THREE.Mesh(headGeo, furMat);
    head.position.set(0, 0.56, 0.3);
    head.castShadow = true;
    this.group.add(head);

    const eyeGeo = GeometryCache.getOrCreate(
      'wildlife:eye',
      () => new THREE.SphereGeometry(0.025, 8, 8)
    );
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.085, 0.58, 0.47);
      this.group.add(eye);
    }

    const earGeo = GeometryCache.getOrCreate(
      'wildlife:ear-cone',
      () => new THREE.ConeGeometry(0.07, 0.17, 14)
    );
    const earL = new THREE.Mesh(earGeo, creamMat);
    earL.position.set(-0.1, 0.78, 0.28);
    const earR = new THREE.Mesh(earGeo, creamMat);
    earR.position.set(0.1, 0.78, 0.28);
    this.group.add(earL, earR);

    const tailGeo = GeometryCache.getOrCreate(
      'wildlife:tail-cone',
      () => new THREE.ConeGeometry(0.12, 0.36, 14)
    );
    const tail = new THREE.Mesh(tailGeo, furMat);
    tail.position.set(0, 0.44, -0.42);
    tail.rotation.x = -0.9;
    tail.castShadow = true;
    this.group.add(tail);

    // Rotating violet static collar (#9333EA)
    const collarGeo = GeometryCache.getOrCreate(
      'wildlife:collar',
      () => new THREE.TorusGeometry(0.22, 0.04, 8, 18)
    );
    const collarMat = new THREE.MeshStandardMaterial({
      color: PALETTE.CORRUPTION_VIOLET,
      emissive: PALETTE.CORRUPTION_VIOLET,
      emissiveIntensity: 1.8,
      roughness: 0.25,
    });
    this.collar = new THREE.Mesh(collarGeo, collarMat);
    this.collar.position.set(0, 0.52, 0.22);
    this.collar.rotation.x = Math.PI / 3;
    this.group.add(this.collar);

    this.collarHalo = createAdditiveHalo(PALETTE.CORRUPTION_VIOLET, 0.3, 0.3);
    this.collarHalo.position.copy(this.collar.position);
    this.group.add(this.collarHalo);

    this.group.position.set(this.x, this.y, this.z);
    this.shadow = createBlobShadow(0.45, 0.24);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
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
      this.collar.rotation.z += 2.2 * dt;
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

    const swing = Math.sin(this.hopPhase * 1.4) * 0.45;
    for (let i = 0; i < this.legs.length; i++) {
      this.legs[i].rotation.x = i % 2 === 0 ? swing : -swing;
    }

    const hopY = Math.abs(Math.sin(this.hopPhase)) * 0.28;
    this.group.position.set(this.x, this.y + hopY, this.z);
    this.group.rotation.y = Math.atan2(dx, dz);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
    this.shadow.scale.setScalar(Math.max(0.6, 1 - hopY * 0.4));
  }
}
