import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAdditiveHalo, createBlobShadow } from '../core/Engine';
import { PALETTE } from '../core/Palette';
import { distSqXZ } from '../core/Physics';
import { GeometryCache } from '../graphics/GeometryCache';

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
  private readonly gyroRing: THREE.Mesh;
  private readonly halo: THREE.Mesh;
  private readonly bodyMesh: THREE.Group;

  constructor(id: string, x: number, y: number, z: number, patrolRadius: number) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.z = z;
    this.originX = x;
    this.originZ = z;
    this.patrolRadius = patrolRadius;

    this.bodyMesh = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({
      color: PALETTE.WARM_BRASS,
      roughness: 0.45,
      metalness: 0.45,
    });
    const chassisMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STONE_MID,
      roughness: 0.85,
      metalness: 0.0,
    });
    const screenMat = new THREE.MeshStandardMaterial({
      color: PALETTE.DARK_SLATE,
      roughness: 0.4,
      metalness: 0.0,
    });
    this.eyeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.ALERT_CRIMSON,
      emissive: PALETTE.ALERT_CRIMSON,
      emissiveIntensity: 1.75,
      roughness: 0.25,
    });

    // Clean rounded-cuboid Sentry Bot chassis
    const chassisGeo = GeometryCache.getOrCreate(
      'bot:chassis',
      () => new RoundedBoxGeometry(0.68, 0.52, 0.62, 2, 0.12)
    );
    const chassis = new THREE.Mesh(chassisGeo, chassisMat);
    chassis.position.y = 0.66;
    chassis.castShadow = chassis.receiveShadow = true;
    this.bodyMesh.add(chassis);

    // 4 simple articulated capsule legs
    const legGeo = GeometryCache.getOrCreate(
      'bot:leg',
      () => new THREE.CapsuleGeometry(0.055, 0.24, 6, 10)
    );
    const legOffsets: Array<[number, number, number]> = [
      [-0.28, 0.22, 0.32],
      [0.28, 0.22, -0.32],
      [-0.28, -0.22, 0.32],
      [0.28, -0.22, -0.32],
    ];
    for (const [lx, lz, tilt] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, brassMat);
      leg.position.set(lx, 0.28, lz);
      leg.rotation.z = tilt;
      leg.castShadow = true;
      this.bodyMesh.add(leg);
    }

    // Top antenna ring
    const ringGeo = GeometryCache.getOrCreate(
      'bot:gyro-ring',
      () => new THREE.TorusGeometry(0.22, 0.04, 8, 16)
    );
    this.gyroRing = new THREE.Mesh(ringGeo, brassMat);
    this.gyroRing.rotation.x = Math.PI / 2;
    this.gyroRing.position.y = 1.02;
    this.gyroRing.castShadow = true;
    this.bodyMesh.add(this.gyroRing);

    // Expressive screen face + single glowing eye
    const screenGeo = GeometryCache.getOrCreate(
      'bot:screen',
      () => new RoundedBoxGeometry(0.48, 0.26, 0.08, 2, 0.04)
    );
    const screen = new THREE.Mesh(screenGeo, screenMat);
    screen.position.set(0, 0.68, 0.3);
    this.bodyMesh.add(screen);

    const eyeGeo = GeometryCache.getOrCreate(
      'bot:eye',
      () => new THREE.SphereGeometry(0.085, 12, 10)
    );
    const eye = new THREE.Mesh(eyeGeo, this.eyeMat);
    eye.scale.set(1.0, 1.0, 0.55);
    eye.position.set(0, 0.68, 0.34);
    this.bodyMesh.add(eye);

    this.halo = createAdditiveHalo(PALETTE.ALERT_CRIMSON, 0.28, 0.24);
    this.halo.position.copy(eye.position);
    this.bodyMesh.add(this.halo);

    this.group.add(this.bodyMesh);
    this.group.position.set(this.x, this.y, this.z);

    this.shadow = createBlobShadow(0.55, 0.28);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
  }

  public hitBySever(): boolean {
    if (this.calmed) return false;
    this.hp -= 1;
    if (this.hp <= 0) {
      this.calmed = true;
      this.eyeMat.color.setHex(PALETTE.CALM_TEAL);
      this.eyeMat.emissive.setHex(PALETTE.CALM_TEAL);
      this.eyeMat.emissiveIntensity = 0.9;
      (this.halo.material as THREE.MeshBasicMaterial).color.setHex(PALETTE.CALM_TEAL);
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
      this.bodyMesh.position.y += (-0.16 - this.bodyMesh.position.y) * Math.min(1, 5 * dt);
      this.gyroRing.position.y += (0.94 - this.gyroRing.position.y) * Math.min(1, 5 * dt);
      return;
    }

    this.gyroRing.rotation.z += 2.2 * dt;

    const dSq = distSqXZ(this.x, this.z, heroX, heroZ);
    if (dSq < 12 * 12) {
      const dx = heroX - this.x;
      const dz = heroZ - this.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      this.group.rotation.y = Math.atan2(dx, dz);

      this.fireTimer -= dt;
      if (this.fireTimer <= 0) {
        this.fireTimer = 1.9;
        onFire(this.x, this.y + 0.7, this.z, dx / dist, dz / dist);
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

    this.bodyMesh.position.y = Math.sin(this.angle * 3) * 0.06;
    this.group.position.set(this.x, this.y, this.z);
    this.shadow.position.set(this.x, this.y + 0.03, this.z);
  }
}
