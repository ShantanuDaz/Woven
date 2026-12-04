import * as THREE from 'three';
import { PALETTE } from '../core/Palette';

interface SparkParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface DustParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  baseScale: number;
}

interface ShockwaveRing {
  active: boolean;
  life: number;
  maxLife: number;
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
}

/**
 * Pre-allocated GPU particle pool for drifting pollen, sever sparks,
 * footstep/landing dust puffs, and radial sever shockwave rings.
 * Zero per-frame allocations.
 */
export class ParticleSystem {
  public readonly group = new THREE.Group();

  private readonly pollenCount: number;
  private readonly pollenGeo: THREE.BufferGeometry;
  private readonly pollenPosAttr: THREE.BufferAttribute;

  private readonly sparks: SparkParticle[] = [];
  private readonly sparkMesh: THREE.InstancedMesh;

  private readonly dust: DustParticle[] = [];
  private readonly dustMesh: THREE.InstancedMesh;

  private readonly shockwaves: ShockwaveRing[] = [];
  private readonly dummy = new THREE.Object3D();

  constructor(pollenCount = 70, sparkPoolSize = 48, dustPoolSize = 32) {
    this.pollenCount = pollenCount;

    // 1. Drifting golden pollen / spores
    const positions = new Float32Array(pollenCount * 3);
    for (let i = 0; i < pollenCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = Math.random() * 6.5;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 34 - 4;
    }
    this.pollenGeo = new THREE.BufferGeometry();
    this.pollenPosAttr = new THREE.BufferAttribute(positions, 3);
    this.pollenGeo.setAttribute('position', this.pollenPosAttr);

    const pollenMat = new THREE.PointsMaterial({
      color: PALETTE.FLOWER_CREAM,
      size: 0.14,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.group.add(new THREE.Points(this.pollenGeo, pollenMat));

    // 2. Pooled sever/impact sparks via single InstancedMesh
    const sparkGeo = new THREE.OctahedronGeometry(0.08, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: PALETTE.HERO1_CORE,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkPoolSize);
    this.sparkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkMesh.frustumCulled = false;

    for (let i = 0; i < sparkPoolSize; i++) {
      this.sparks.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.4,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.sparkMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.sparkMesh);

    // 3. Pooled footstep / jump-landing dust puffs
    const dustGeo = new THREE.IcosahedronGeometry(0.11, 0);
    const dustMat = new THREE.MeshBasicMaterial({
      color: PALETTE.STONE_SUNLIT,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.dustMesh = new THREE.InstancedMesh(dustGeo, dustMat, dustPoolSize);
    this.dustMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.dustMesh.frustumCulled = false;

    for (let i = 0; i < dustPoolSize; i++) {
      this.dust.push({
        active: false,
        x: 0,
        y: -999,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.35,
        baseScale: 1,
      });
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.dustMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.dustMesh);

    // 4. Pooled radial shockwave rings
    const ringGeo = new THREE.RingGeometry(0.45, 0.58, 24);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: PALETTE.RESONANCE_CYAN,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.group.add(mesh);
      this.shockwaves.push({
        active: false,
        life: 0,
        maxLife: 0.32,
        mesh,
        mat,
      });
    }
  }

  public spawnSeverSparks(x: number, y: number, z: number, count = 8): void {
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const s = this.sparks[i];
      if (s.active) continue;
      const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
      const speed = 2.4 + Math.random() * 2.6;
      s.active = true;
      s.x = x;
      s.y = y;
      s.z = z;
      s.vx = Math.cos(angle) * speed;
      s.vy = 1.6 + Math.random() * 2.2;
      s.vz = Math.sin(angle) * speed;
      s.life = 0;
      s.maxLife = 0.35 + Math.random() * 0.15;
      spawned += 1;
    }
  }

  public spawnDustPuff(x: number, y: number, z: number, count = 3): void {
    let spawned = 0;
    for (let i = 0; i < this.dust.length && spawned < count; i++) {
      const d = this.dust[i];
      if (d.active) continue;
      const angle = (spawned / count) * Math.PI * 2 + Math.random() * 0.8;
      const speed = 0.6 + Math.random() * 0.9;
      d.active = true;
      d.x = x + (Math.random() - 0.5) * 0.2;
      d.y = y + 0.08;
      d.z = z + (Math.random() - 0.5) * 0.2;
      d.vx = Math.cos(angle) * speed;
      d.vy = 0.45 + Math.random() * 0.45;
      d.vz = Math.sin(angle) * speed;
      d.life = 0;
      d.maxLife = 0.28 + Math.random() * 0.12;
      d.baseScale = 0.7 + Math.random() * 0.55;
      spawned += 1;
    }
  }

  public spawnShockwave(x: number, y: number, z: number, colorHex = PALETTE.RESONANCE_CYAN): void {
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (sw.active) continue;
      sw.active = true;
      sw.life = 0;
      sw.mat.color.setHex(colorHex);
      sw.mat.opacity = 0.95;
      sw.mesh.position.set(x, y + 0.15, z);
      sw.mesh.scale.setScalar(0.5);
      sw.mesh.visible = true;
      return;
    }
  }

  public update(dt: number): void {
    for (let i = 0; i < this.pollenCount; i++) {
      let y = this.pollenPosAttr.getY(i) + dt * 0.38;
      if (y > 7.5) y = -0.8;
      this.pollenPosAttr.setY(i, y);
    }
    this.pollenPosAttr.needsUpdate = true;

    let sparksChanged = false;
    for (let i = 0; i < this.sparks.length; i++) {
      const s = this.sparks[i];
      if (!s.active) continue;
      sparksChanged = true;
      s.life += dt;
      if (s.life >= s.maxLife) {
        s.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      s.vy -= 8.0 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      this.dummy.position.set(s.x, s.y, s.z);
      this.dummy.scale.setScalar(1 - s.life / s.maxLife);
      this.dummy.updateMatrix();
      this.sparkMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (sparksChanged) this.sparkMesh.instanceMatrix.needsUpdate = true;

    let dustChanged = false;
    for (let i = 0; i < this.dust.length; i++) {
      const d = this.dust[i];
      if (!d.active) continue;
      dustChanged = true;
      d.life += dt;
      if (d.life >= d.maxLife) {
        d.active = false;
        this.dummy.position.set(0, -999, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.dustMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      const t = d.life / d.maxLife;
      this.dummy.position.set(d.x, d.y, d.z);
      this.dummy.scale.setScalar(d.baseScale * (1 - t * 0.7));
      this.dummy.updateMatrix();
      this.dustMesh.setMatrixAt(i, this.dummy.matrix);
    }
    if (dustChanged) this.dustMesh.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      if (!sw.active) continue;
      sw.life += dt;
      const t = sw.life / sw.maxLife;
      if (t >= 1) {
        sw.active = false;
        sw.mesh.visible = false;
        continue;
      }
      sw.mesh.scale.setScalar(0.5 + t * 3.6);
      sw.mat.opacity = 0.95 * (1 - t);
    }
  }
}
