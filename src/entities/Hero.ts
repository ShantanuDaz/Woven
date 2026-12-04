import * as THREE from 'three';
import { createBlobShadow } from '../core/Engine';
import {
  resolveGroundSupport,
  resolveHorizontalPlatformCollisions,
  type PlatformRuntime,
} from '../core/Physics';
import type { HeadStyle, HeroConfig, HeroInputState, Vec3 } from '../core/types';
import type { HeroProfile } from '../state/journeyDb';
import { CharacterFactory, type HeroRig } from './CharacterFactory';

function mapHoodToHeadStyle(hood: HeroProfile['hoodStyle']): HeadStyle {
  if (hood === 'crown') return 'BotanistHat';
  if (hood === 'cowl') return 'Goggles';
  return 'Hood';
}

export class Hero {
  public readonly group = new THREE.Group();
  public readonly visual = new THREE.Group();
  public readonly shadow: THREE.Mesh;

  private rig!: HeroRig;
  private walkCycle = 0;
  private stepDustTimer = 0;
  public justLanded = false;
  public justStepped = false;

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

  constructor(config?: HeroConfig) {
    const defaultCfg: HeroConfig = config ?? {
      id: 'local-hero',
      name: 'Lyra',
      resonanceColor: '#2EE6D6',
      cloakColor: '#E85D4A',
      playerIndex: 0,
      outfitType: 'Poncho',
      headStyle: 'Hood',
      weaponConduit: 'Staff',
    };
    this.buildRig(defaultCfg);
    this.group.add(this.visual);
    this.shadow = createBlobShadow(0.55, 0.32);
  }

  private buildRig(config: HeroConfig): void {
    if (this.rig) {
      this.visual.remove(this.rig.root);
    }
    this.rig = CharacterFactory.createHero(config);
    // Keep ground shadow managed by Hero for jump projection
    this.rig.shadowDisc.visible = false;
    this.visual.add(this.rig.root);
  }

  public getChestCrystal(): THREE.Object3D {
    return this.rig.chestCrystal;
  }

  public applyProfile(profile: HeroProfile, playerIndex = 0): void {
    const legacyTeal = profile.cloakColor.toLowerCase() === '#3ecfb2';
    const cloakColor = legacyTeal ? '#E85D4A' : profile.cloakColor;
    const glowColor =
      profile.glowColor.toLowerCase() === '#5ef2ff' ? '#2EE6D6' : profile.glowColor;

    this.buildRig({
      id: profile.id,
      name: profile.name,
      resonanceColor: glowColor || '#2EE6D6',
      cloakColor: cloakColor || undefined,
      playerIndex,
      outfitType: 'Poncho',
      headStyle: mapHoodToHeadStyle(profile.hoodStyle),
      weaponConduit: 'Staff',
    });
    this.rig.tunicMat.color.set(profile.tunicColor || '#F5EFE6');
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

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.vel.y = jumpVel;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.squashY = 1.28;
      onJump();
    }

    this.vel.y += gravity * dt;
    this.pos.x += this.vel.x * dt;
    this.pos.z += this.vel.z * dt;
    resolveHorizontalPlatformCollisions(this.pos, this.radius, platforms);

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
        this.justLanded = true;
      }
      this.pos.y = support.currentY;
      this.vel.y = 0;
      this.grounded = true;
      this.groundY = support.currentY;
    } else {
      this.grounded = false;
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

    if (this.pos.y < -12) {
      this.pos.x = this.spawnPos.x;
      this.pos.y = this.spawnPos.y + 1.5;
      this.pos.z = this.spawnPos.z;
      this.vel.x = 0;
      this.vel.y = 0;
      this.vel.z = 0;
    }

    if (input.hasPointerAim) {
      const dx = input.aimX - this.pos.x;
      const dz = input.aimZ - this.pos.z;
      if (dx * dx + dz * dz > 0.01) {
        this.yaw = Math.atan2(dx, dz);
      }
    } else if (Math.hypot(this.vel.x, this.vel.z) > 0.5) {
      this.yaw = Math.atan2(this.vel.x, this.vel.z);
    }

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

    this.squashY += (1 - this.squashY) * Math.min(1, 14 * dt);
    const invSquash = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.visual.scale.set(invSquash, this.squashY, invSquash);

    const speedXZ = Math.hypot(this.vel.x, this.vel.z);
    if (this.grounded && speedXZ > 0.4) {
      this.walkCycle += dt * speedXZ * 2.2;
      this.stepDustTimer += dt;
      if (this.stepDustTimer >= 0.24) {
        this.stepDustTimer = 0;
        this.justStepped = true;
      }
      const swing = Math.sin(this.walkCycle) * 0.68;
      this.rig.leftLegPivot.rotation.x = swing;
      this.rig.rightLegPivot.rotation.x = -swing;
      this.rig.leftArmPivot.rotation.x = -swing * 0.65;
      this.rig.rightArmPivot.rotation.x = swing * 0.65;
      this.rig.bodyPivot.position.y = 0.44 + Math.abs(Math.sin(this.walkCycle)) * 0.065;

      // 3-segment scarf trailing behind velocity
      for (let i = 0; i < this.rig.scarfSegments.length; i++) {
        const seg = this.rig.scarfSegments[i];
        const wave = Math.sin(this.walkCycle - i * 0.65) * 0.05;
        seg.position.x += (wave - seg.position.x) * Math.min(1, 12 * dt);
        seg.position.y += (0.04 * i - seg.position.y) * Math.min(1, 10 * dt);
      }
    } else {
      const relax = Math.min(1, 10 * dt);
      this.rig.leftLegPivot.rotation.x *= 1 - relax;
      this.rig.rightLegPivot.rotation.x *= 1 - relax;
      this.rig.leftArmPivot.rotation.x *= 1 - relax;
      this.rig.rightArmPivot.rotation.x *= 1 - relax;
      this.rig.bodyPivot.position.y += (0.44 - this.rig.bodyPivot.position.y) * relax;
      for (let i = 0; i < this.rig.scarfSegments.length; i++) {
        const seg = this.rig.scarfSegments[i];
        seg.position.x *= 1 - relax;
        seg.position.y += (-i * 0.06 - seg.position.y) * relax;
      }
    }

    // BodyPivot leans 10° (0.175 rad) into velocity or spins on dodge
    if (this.dodgeTimer > 0) {
      this.rig.bodyPivot.rotation.x += 18 * dt;
    } else {
      const targetLean = this.grounded ? Math.min(0.175, speedXZ * 0.024) : 0;
      this.rig.bodyPivot.rotation.x += (targetLean - this.rig.bodyPivot.rotation.x) * Math.min(1, 12 * dt);
    }

    this.visual.visible = this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    const heightAboveGround = Math.max(0, this.pos.y - this.groundY);
    const shadowScale = Math.max(0.42, 1 - heightAboveGround * 0.11);
    this.shadow.position.set(this.pos.x, this.groundY + 0.03, this.pos.z);
    this.shadow.scale.setScalar(shadowScale);
    this.shadow.visible = heightAboveGround < 7;
  }
}
