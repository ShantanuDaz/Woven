import * as THREE from 'three';
import { createAdditiveHalo } from '../engine/SceneManager';
import { PALETTE } from '../engine/Palette';

export interface Projectile {
  active: boolean;
  isEnemy: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  life: number;
  mesh: THREE.Group;
}

interface Spark {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  mesh: THREE.Mesh;
}

export class ProjectilePool {
  private readonly pool: Projectile[] = [];
  private readonly sparks: Spark[] = [];
  private readonly parent: THREE.Object3D;

  constructor(parent: THREE.Object3D, capacity = 48) {
    this.parent = parent;
    const orbGeo = new THREE.OctahedronGeometry(0.22, 0);
    const sparkGeo = new THREE.OctahedronGeometry(0.08, 0);

    for (let i = 0; i < capacity; i++) {
      const group = new THREE.Group();
      const coreMat = new THREE.MeshStandardMaterial({
        color: PALETTE.HERO1_CORE,
        emissive: PALETTE.HERO1_CORE,
        emissiveIntensity: 2.0,
        roughness: 0.2,
        flatShading: true,
      });
      const core = new THREE.Mesh(orbGeo, coreMat);
      const halo = createAdditiveHalo(PALETTE.HERO1_ACCENT, 0.36, 0.32);
      group.add(core);
      group.add(halo);
      group.visible = false;
      this.parent.add(group);

      this.pool.push({
        active: false,
        isEnemy: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vz: 0,
        life: 0,
        mesh: group,
      });
    }

    // Impact spark pool (ART_BIBLE Section 4: 6-8 fading spark particles on impact)
    for (let i = 0; i < 40; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: PALETTE.HERO1_CORE });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.parent.add(mesh);
      this.sparks.push({
        active: false,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        mesh,
      });
    }
  }

  public spawnImpactSparks(x: number, y: number, z: number, color: number, count = 7): void {
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const s = this.sparks[i];
      if (!s.active) {
        const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 2.5 + Math.random() * 2.5;
        s.active = true;
        s.x = x;
        s.y = y;
        s.z = z;
        s.vx = Math.cos(angle) * speed;
        s.vy = 2.0 + Math.random() * 2.5;
        s.vz = Math.sin(angle) * speed;
        s.life = 0.36;
        s.mesh.visible = true;
        s.mesh.scale.setScalar(1);
        (s.mesh.material as THREE.MeshBasicMaterial).color.setHex(color);
        spawned += 1;
      }
    }
  }

  public spawn(
    x: number,
    y: number,
    z: number,
    dirX: number,
    dirZ: number,
    speed: number,
    isEnemy = false
  ): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.isEnemy = isEnemy;
        p.x = x;
        p.y = y;
        p.z = z;
        p.vx = dirX * speed;
        p.vz = dirZ * speed;
        p.life = 1.4;
        p.mesh.visible = true;
        p.mesh.position.set(x, y, z);

        const core = p.mesh.children[0] as THREE.Mesh;
        const halo = p.mesh.children[1] as THREE.Mesh;
        const coreMat = core.material as THREE.MeshStandardMaterial;
        const haloMat = halo.material as THREE.MeshBasicMaterial;
        if (isEnemy) {
          coreMat.color.setHex(PALETTE.STATIC_EYE);
          coreMat.emissive.setHex(PALETTE.STATIC_EYE);
          haloMat.color.setHex(PALETTE.STATIC_VIOLET);
        } else {
          coreMat.color.setHex(PALETTE.HERO1_CORE);
          coreMat.emissive.setHex(PALETTE.HERO1_CORE);
          haloMat.color.setHex(PALETTE.HERO1_ACCENT);
        }
        return;
      }
    }
  }

  public getActive(): Projectile[] {
    return this.pool;
  }

  public update(dt: number): void {
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, p.y, p.z);
      p.mesh.rotation.y += 8 * dt;
      p.mesh.rotation.x += 5 * dt;
    }

    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      s.vy -= 14 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      s.mesh.position.set(s.x, s.y, s.z);
      s.mesh.scale.setScalar(Math.max(0.1, s.life / 0.36));
    }
  }

  public clearAll(): void {
    for (let i = 0; i < this.pool.length; i++) {
      this.pool[i].active = false;
      this.pool[i].mesh.visible = false;
    }
    for (let i = 0; i < this.sparks.length; i++) {
      this.sparks[i].active = false;
      this.sparks[i].mesh.visible = false;
    }
  }
}
