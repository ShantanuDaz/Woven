import type { PlatformDef } from './types';

export interface PlatformRuntime extends PlatformDef {
  currentY: number;
  baseY: number;
  phase: number;
}

/**
 * Finds the highest walkable platform surface under cylinder (x, z)
 * that is at or below (feetY + stepUpTolerance).
 */
export function resolveGroundSupport(
  x: number,
  feetY: number,
  z: number,
  radius: number,
  platforms: PlatformRuntime[],
  stepUpTolerance = 0.45
): PlatformRuntime | null {
  let best: PlatformRuntime | null = null;
  let bestY = -Infinity;

  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    const halfW = p.width * 0.5 + radius * 0.55;
    const halfD = p.depth * 0.5 + radius * 0.55;
    if (Math.abs(x - p.x) <= halfW && Math.abs(z - p.z) <= halfD) {
      if (p.currentY <= feetY + stepUpTolerance && p.currentY > bestY) {
        bestY = p.currentY;
        best = p;
      }
    }
  }
  return best;
}

/**
 * Resolves horizontal cylinder-vs-AABB collisions against platform walls
 * that rise above the entity's feet.
 */
export function resolveHorizontalPlatformCollisions(
  pos: { x: number; y: number; z: number },
  radius: number,
  platforms: PlatformRuntime[]
): void {
  for (let i = 0; i < platforms.length; i++) {
    const p = platforms[i];
    const top = p.currentY;
    const bottom = p.currentY - p.height;

    // Only collide horizontally if entity body overlaps the vertical slab
    if (pos.y >= top - 0.35 || pos.y + 1.4 <= bottom) {
      continue;
    }

    const minX = p.x - p.width * 0.5;
    const maxX = p.x + p.width * 0.5;
    const minZ = p.z - p.depth * 0.5;
    const maxZ = p.z + p.depth * 0.5;

    const closestX = Math.max(minX, Math.min(pos.x, maxX));
    const closestZ = Math.max(minZ, Math.min(pos.z, maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const push = radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        // Inside AABB: push out along shallowest axis
        const penLeft = Math.abs(pos.x - minX);
        const penRight = Math.abs(maxX - pos.x);
        const penTop = Math.abs(pos.z - minZ);
        const penBottom = Math.abs(maxZ - pos.z);
        const minPen = Math.min(penLeft, penRight, penTop, penBottom);
        if (minPen === penLeft) pos.x = minX - radius;
        else if (minPen === penRight) pos.x = maxX + radius;
        else if (minPen === penTop) pos.z = minZ - radius;
        else pos.z = maxZ + radius;
      }
    }
  }
}

export function distSqXZ(ax: number, az: number, bx: number, bz: number): number {
  const dx = ax - bx;
  const dz = az - bz;
  return dx * dx + dz * dz;
}
