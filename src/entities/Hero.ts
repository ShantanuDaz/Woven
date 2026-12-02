import * as THREE from 'three';
import { createAdditiveHalo, createBlobShadow } from '../engine/SceneManager';
import { PALETTE } from '../engine/Palette';
import { buildArticulatedHuman, type ArticulatedHumanParts } from './HumanRig';
import {
  resolveGroundSupport,
  resolveHorizontalPlatformCollisions,
  type PlatformRuntime,
} from '../engine/Physics';
import type { HeroInputState, Vec3 } from '../engine/types';
import type { HeroProfile, HoodStyle } from '../store/journeyDb';

export class Hero {
  public readonly group = new THREE.Group();
  public readonly visual = new THREE.Group();
  public readonly shadow: THREE.Mesh;

  private rig!: ArticulatedHumanParts;
  private cloakMat!: THREE.MeshStandardMaterial;
  private tunicMat!: THREE.MeshStandardMaterial;
  private crestMat!: THREE.MeshStandardMaterial;
  private haloMesh!: THREE.Mesh;
  private hoodPointed!: THREE.Mesh;
  private hoodCrown!: THREE.Mesh;
  private hoodCowl!: THREE.Mesh;
  private scarfTailL!: THREE.Mesh;
  private scarfTailR!: THREE.Mesh;
  private walkCycle = 0;

  public readonly pos = { x: 0, y: 0, z: 0 };
  public readonly vel = { x: 0, y: 0, z: 0 };
  public readonly radius = 0.45;

  public yaw = 0;
  public hp = 5;
  public maxHp = 5;
  public grounded = false;

  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private dodgeTimer = 0;
  private dodgeCooldown = 0;
  private dodgeDirX = 0;
  private dodgeDirZ = 1;
  private fireCooldown = 0;
  private invulnTimer = 0;
  private squashY = 1;
  private groundY = 0;
  private spawnPos: Vec3 = { x: 0, y: 0, z: 0 };

  constructor() {
    this.buildMesh();
    this.group.add(this.visual);
    this.shadow = createBlobShadow(0.55, 0.34);
  }

  private buildMesh(): void {
    // Articulated stylized human traveler (ART_BIBLE Section 1 & 3)
    this.rig = buildArticulatedHuman({
      cloakColor: PALETTE.HERO1_ACCENT,
      tunicColor: PALETTE.STONE_SUNLIT,
      withCloak: true,
    });
    this.cloakMat = this.rig.cloakMat;
    this.tunicMat = this.rig.tunicMat;
    this.visual.add(this.rig.root);

    this.crestMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO1_CORE,
      emissive: PALETTE.HERO1_ACCENT,
      emissiveIntensity: 1.85,
      roughness: 0.25,
      metalness: 0.05,
      flatShading: true,
    });

    // Scarf collar + flowing scarf tails attached to torso
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.14, 10), this.tunicMat);
    scarf.position.set(0, 0.54, 0);
    scarf.castShadow = true;
    this.rig.torsoGroup.add(scarf);

    this.scarfTailL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.42, 6), this.tunicMat);
    this.scarfTailL.position.set(-0.12, 0.4, -0.22);
    this.scarfTailL.rotation.x = -0.65;
    this.rig.torsoGroup.add(this.scarfTailL);

    this.scarfTailR = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.36, 6), this.tunicMat);
    this.scarfTailR.position.set(0.1, 0.42, -0.2);
    this.scarfTailR.rotation.x = -0.55;
    this.rig.torsoGroup.add(this.scarfTailR);

    // Headgear attached to headGroup
    this.hoodPointed = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.42, 8), this.cloakMat);
    this.hoodPointed.position.set(0, 0.36, -0.05);
    this.hoodPointed.rotation.x = -0.35;
    this.hoodPointed.castShadow = true;
    this.rig.headGroup.add(this.hoodPointed);

    this.hoodCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.14, 8), this.crestMat);
    this.hoodCrown.position.set(0, 0.42, 0);
    this.hoodCrown.visible = false;
    this.hoodCrown.castShadow = true;
    this.rig.headGroup.add(this.hoodCrown);

    this.hoodCowl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25, 1), this.cloakMat);
    this.hoodCowl.position.set(0, 0.24, -0.05);
    this.hoodCowl.visible = false;
    this.hoodCowl.castShadow = true;
    this.rig.headGroup.add(this.hoodCowl);

    // Floating Resonance Crest behind shoulders
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), this.crestMat);
    crest.position.set(0, 0.46, -0.32);
    this.rig.torsoGroup.add(crest);

    this.haloMesh = createAdditiveHalo(PALETTE.HERO1_CORE, 0.24, 0.28);
    this.haloMesh.position.copy(crest.position);
    this.rig.torsoGroup.add(this.haloMesh);
  }

  public applyProfile(profile: HeroProfile): void {
    this.cloakMat.color.set(profile.cloakColor);
    this.tunicMat.color.set(profile.tunicColor);
    this.crestMat.color.set(profile.glowColor);
    this.crestMat.emissive.set(profile.glowColor);
    (this.haloMesh.material as THREE.MeshBasicMaterial).color.set(profile.glowColor);
    this.setHoodStyle(profile.hoodStyle);
  }

  private setHoodStyle(style: HoodStyle): void {
    this.hoodPointed.visible = style === 'pointed';
    this.hoodCrown.visible = style === 'crown';
    this.hoodCowl.visible = style === 'cowl';
  }

  public spawnAt(pos: Vec3): void {
    this.spawnPos = { ...pos };
    this.pos.x = pos.x;
    this.pos.y = pos.y;
    this.pos.z = pos.z;
    this.vel.x = 0;
    this.vel.y = 0;
    this.vel.z = 0;
    this.hp = this.maxHp;
    this.grounded = true;
    this.groundY = pos.y;
    this.syncTransforms(0);
  }

  public update(
    dt: number,
    input: HeroInputState,
    platforms: PlatformRuntime[],
    onJump: () => void,
    onDodge: () => void,
    onFire: (x: number, y: number, z: number, dirX: number, dirZ: number) => void
  ): void {
    const moveSpeed = 7.4;
    const gravity = -26;
    const jumpVel = 10.6;
    const dodgeSpeed = 14.5;

    if (this.dodgeCooldown > 0) this.dodgeCooldown -= dt;
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;

    // Input buffering for snappy platforming
    if (input.jumpPressed) {
      this.jumpBufferTimer = 0.14;
    } else if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer -= dt;
    }

    if (this.grounded) {
      this.coyoteTimer = 0.12;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    // Trigger dodge roll
    if (input.dodgePressed && this.dodgeCooldown <= 0 && this.dodgeTimer <= 0) {
      const len = Math.hypot(input.moveX, input.moveZ);
      if (len > 0.1) {
        this.dodgeDirX = input.moveX / len;
        this.dodgeDirZ = input.moveZ / len;
      } else {
        this.dodgeDirX = Math.sin(this.yaw);
        this.dodgeDirZ = Math.cos(this.yaw);
      }
      this.dodgeTimer = 0.22;
      this.dodgeCooldown = 0.55;
      this.invulnTimer = Math.max(this.invulnTimer, 0.28);
      this.squashY = 0.72;
      onDodge();
    }

    // Horizontal velocity
    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      this.vel.x = this.dodgeDirX * dodgeSpeed;
      this.vel.z = this.dodgeDirZ * dodgeSpeed;
    } else {
      const len = Math.hypot(input.moveX, input.moveZ);
      const nx = len > 1 ? input.moveX / len : input.moveX;
      const nz = len > 1 ? input.moveZ / len : input.moveZ;
      const accel = this.grounded ? 18 : 10;
      const blend = 1 - Math.exp(-accel * dt);
      this.vel.x += (nx * moveSpeed - this.vel.x) * blend;
      this.vel.z += (nz * moveSpeed - this.vel.z) * blend;
    }

    // Jump execution
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vel.y = jumpVel;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashY = 1.28;
      onJump();
    }

    // Gravity
    this.vel.y += gravity * dt;

    // Integrate X & Z then resolve walls
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    resolveHorizontalPlatformCollisions(this.pos, this.radius, platforms);

    // Integrate Y & resolve platform landing
    const prevY = this.pos.y;
    this.pos.y += this.vel.y * dt;

    const support = resolveGroundSupport(
      this.pos.x,
      prevY,
      this.pos.z,
      this.radius,
      platforms,
      0.55
    );

    if (support && this.vel.y <= 0 && this.pos.y <= support.currentY) {
      if (!this.grounded && this.vel.y < -6) {
        this.squashY = 0.78;
      }
      this.pos.y = support.currentY;
      this.vel.y = 0;
      this.grounded = true;
      this.groundY = support.currentY;
    } else {
      this.grounded = false;
      // Find lowest shadow projection plane beneath hero
      const below = resolveGroundSupport(
        this.pos.x,
        this.pos.y + 0.1,
        this.pos.z,
        this.radius,
        platforms,
        20
      );
      this.groundY = below ? below.currentY : this.pos.y - 6;
    }

    // Respawn safety if fallen off floating islands
    if (this.pos.y < -12) {
      this.pos.x = this.spawnPos.x;
      this.pos.y = this.spawnPos.y + 1.5;
      this.pos.z = this.spawnPos.z;
      this.vel.x = 0;
      this.vel.y = 0;
      this.vel.z = 0;
    }

    // Facing / Aiming
    if (input.hasPointerAim) {
      const dx = input.aimX - this.pos.x;
      const dz = input.aimZ - this.pos.z;
      if (dx * dx + dz * dz > 0.01) {
        this.yaw = Math.atan2(dx, dz);
      }
    } else if (Math.hypot(this.vel.x, this.vel.z) > 0.5) {
      this.yaw = Math.atan2(this.vel.x, this.vel.z);
    }

    // Mind Sever fire (2-frame squash-and-stretch pulse)
    if (input.firePressed && this.fireCooldown <= 0) {
      this.fireCooldown = 0.24;
      const dirX = Math.sin(this.yaw);
      const dirZ = Math.cos(this.yaw);
      onFire(this.pos.x + dirX * 0.65, this.pos.y + 0.85, this.pos.z + dirZ * 0.65, dirX, dirZ);
      this.squashY = 0.82;
    }

    this.syncTransforms(dt);
  }

  public takeDamage(amount: number): boolean {
    if (this.invulnTimer > 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 0.9;
    this.squashY = 1.25;
    if (this.hp === 0) {
      // Non-lethal gentle respawn at last safe spot
      this.hp = this.maxHp;
      this.pos.x = this.spawnPos.x;
      this.pos.y = this.spawnPos.y + 1;
      this.pos.z = this.spawnPos.z;
    }
    return true;
  }

  private syncTransforms(dt: number): void {
    this.group.position.set(this.pos.x, this.pos.y, this.pos.z);
    this.group.rotation.y = this.yaw;

    // Squash & stretch recovery
    this.squashY += (1 - this.squashY) * Math.min(1, 14 * dt);
    const invSquash = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.visual.scale.set(invSquash, this.squashY, invSquash);

    // Walk bobbing, limb swing & velocity lean (ART_BIBLE Section 4)
    const speedXZ = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && speedXZ > 0.4) {
      this.walkCycle += dt * speedXZ * 2.2;
      const swing = Math.sin(this.walkCycle) * 0.65;
      this.rig.legL.rotation.x = swing;
      this.rig.legR.rotation.x = -swing;
      this.rig.armL.rotation.x = -swing * 0.7;
      this.rig.armR.rotation.x = swing * 0.7;
      this.visual.position.y = Math.abs(Math.sin(this.walkCycle)) * 0.08;
      this.scarfTailL.rotation.x = -0.65 - Math.min(0.5, speedXZ * 0.06) + Math.sin(this.walkCycle) * 0.16;
      this.scarfTailR.rotation.x = -0.55 - Math.min(0.5, speedXZ * 0.06) - Math.sin(this.walkCycle) * 0.16;
    } else {
      const relax = Math.min(1, 10 * dt);
      this.rig.legL.rotation.x *= 1 - relax;
      this.rig.legR.rotation.x *= 1 - relax;
      this.rig.armL.rotation.x *= 1 - relax;
      this.rig.armR.rotation.x *= 1 - relax;
      this.visual.position.y *= 0.8;
      this.scarfTailL.rotation.x += (-0.65 - this.scarfTailL.rotation.x) * Math.min(1, 8 * dt);
      this.scarfTailR.rotation.x += (-0.55 - this.scarfTailR.rotation.x) * Math.min(1, 8 * dt);
    }

    // Dodge spin or forward velocity lean
    if (this.dodgeTimer > 0) {
      this.visual.rotation.x += 18 * dt;
    } else {
      const targetLean = this.grounded ? Math.min(0.14, speedXZ * 0.018) : 0;
      this.visual.rotation.x += (targetLean - this.visual.rotation.x) * Math.min(1, 12 * dt);
    }

    // Invulnerability blink
    this.visual.visible = this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    // Jump landing indicator (only visible while airborne; grounded uses PCFShadowMap)
    const heightAboveGround = Math.max(0, this.pos.y - this.groundY);
    const shadowScale = Math.max(0.42, 1 - heightAboveGround * 0.11);
    this.shadow.position.set(this.pos.x, this.groundY + 0.03, this.pos.z);
    this.shadow.scale.setScalar(shadowScale);
    this.shadow.visible = !this.grounded && heightAboveGround > 0.15 && heightAboveGround < 7;
  }
}
