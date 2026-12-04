import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../core/Palette';
import type { LevelDefinition } from '../core/types';
import { GeometryCache } from '../graphics/GeometryCache';
import { MaterialLibrary } from '../graphics/MaterialLibrary';

function hash01(seed: number): number {
  const s = Math.sin(seed) * 43758.5453;
  return s - Math.floor(s);
}

export type TreePaletteKind = 'teal' | 'amber' | 'coral' | 'pine';

const TREE_CANOPY_PALETTES: Record<TreePaletteKind, { base: number; top: number }> = {
  teal: { base: 0x266867, top: 0x449689 },
  amber: { base: 0xd98a2b, top: 0xf2c14e },
  coral: { base: 0xd96b78, top: 0xf7a8b0 },
  pine: { base: 0x266867, top: 0x449689 },
};

const BUSH_PALETTE = { base: 0x6bbf4e, top: 0x9be068 };

let sharedTreeCanopyMat: THREE.MeshStandardMaterial | null = null;
let sharedTreeWindUniform: { value: number } | null = null;

function getSharedTreeCanopyMaterial(windUniform: { value: number }): THREE.MeshStandardMaterial {
  if (sharedTreeCanopyMat && sharedTreeWindUniform === windUniform) {
    return sharedTreeCanopyMat;
  }
  sharedTreeWindUniform = windUniform;
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.0,
    flatShading: false,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uTime;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float sway = sin(uTime * 1.6 + position.x * 1.2 + position.z * 1.0) * 0.035;
        transformed.x += sway * max(0.0, position.y + 0.3);`
      );
  };
  mat.userData.sharedResource = true;
  sharedTreeCanopyMat = mat;
  return mat;
}

function applyVerticalGradient(
  geo: THREE.BufferGeometry,
  minY: number,
  maxY: number,
  baseHex: number,
  topHex: number
): THREE.BufferGeometry {
  const posAttr = geo.getAttribute('position');
  const colors = new Float32Array(posAttr.count * 3);
  const deep = new THREE.Color(baseHex);
  const light = new THREE.Color(topHex);
  const tmp = new THREE.Color();
  const span = Math.max(0.01, maxY - minY);
  for (let i = 0; i < posAttr.count; i++) {
    const y = posAttr.getY(i);
    const t = Math.max(0, Math.min(1, (y - minY) / span));
    tmp.copy(deep).lerp(light, t);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/**
 * Decluttered Soft-Geometric Foliage:
 * - Wide calm grass planes (no spiky grass-blade carpets or pebble noise)
 * - Sparse tiny wildflower clusters (InstancedMesh)
 * - Occasional rounded bush blocks near stone edges and trees (InstancedMesh)
 * - Minimalist trees: 2-3 asymmetrically stacked RoundedBoxGeometry canopies OR 2-3 stacked smooth ConeGeometry pines
 */
export const FoliageScatter = {
  scatterGroundCover(
    def: LevelDefinition,
    parent: THREE.Group,
    _windUniform: { value: number },
    _heroPosUniform: { value: THREE.Vector3 }
  ): void {
    const flowerPositions: Array<{ x: number; y: number; z: number; s: number; color: number }> = [];
    const bushPositions: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      rot: number;
    }> = [];

    const flowerColors = [
      PALETTE.FLOWER_BUTTERCUP,
      PALETTE.FLOWER_CORAL,
      PALETTE.FLOWER_LAVENDER,
      0xfffdf7,
    ];

    // Sparse, intentional wildflower clusters & occasional rounded bush blocks near edges
    for (let pIdx = 0; pIdx < def.platforms.length; pIdx++) {
      const p = def.platforms[pIdx];
      const area = p.width * p.depth;
      const clusterCount = area >= 80 ? 8 : area >= 30 ? 4 : 2;

      for (let i = 0; i < clusterCount; i++) {
        const r1 = hash01((i + 1) * 17.3 + p.x * 31.7 + pIdx * 13.1);
        const r2 = hash01((i + 5) * 43.9 + p.z * 23.1 + pIdx * 29.3);
        const gx = p.x + (r1 - 0.5) * (p.width - 1.8);
        const gz = p.z + (r2 - 0.5) * (p.depth - 1.8);

        if (Math.hypot(gx - def.spawn.x, gz - def.spawn.z) < 2.1) continue;
        // Keep central ochre path strip uncluttered on main islands
        if (p.width >= 10 && Math.abs(gx - p.x) < 1.35) continue;

        const baseColor = flowerColors[i % 3];
        const dots = 2 + (i % 2);
        for (let c = 0; c < dots; c++) {
          const offX = (hash01(i * 7.1 + c * 11.3) - 0.5) * 0.32;
          const offZ = (hash01(i * 9.7 + c * 17.9) - 0.5) * 0.32;
          flowerPositions.push({
            x: gx + offX,
            y: p.y + 0.035,
            z: gz + offZ,
            s: 0.85 + hash01(i + c * 5) * 0.35,
            color: c === 0 ? 0xfffdf7 : baseColor,
          });
        }
      }

      // Occasional rounded bush blocks neatly tucked near stone edges
      const bushCount = area >= 100 ? 5 : area >= 40 ? 3 : 1;
      for (let b = 0; b < bushCount; b++) {
        const rb1 = hash01(b * 23.1 + pIdx * 41.7 + p.x);
        const rb2 = hash01(b * 37.9 + pIdx * 13.3 + p.z);
        const edgeSide = b % 4;
        let bx = p.x + (rb1 - 0.5) * (p.width - 2.2);
        let bz = p.z + (rb2 - 0.5) * (p.depth - 2.2);
        if (edgeSide === 0) bx = p.x + p.width * 0.42;
        else if (edgeSide === 1) bx = p.x - p.width * 0.42;
        else if (edgeSide === 2) bz = p.z + p.depth * 0.42;
        else bz = p.z - p.depth * 0.42;

        if (Math.hypot(bx - def.spawn.x, bz - def.spawn.z) < 2.4) continue;
        const scale = 0.72 + rb1 * 0.4;
        bushPositions.push({
          x: bx,
          y: p.y + 0.18 * scale,
          z: bz,
          sx: scale * 1.15,
          sy: scale * 0.82,
          sz: scale * 1.05,
          rot: Math.round(rb2 * 2) * 0.12,
        });
      }
    }

    // Small wildflower accents near trees and arches
    for (let k = 0; k < def.props.length; k++) {
      const prop = def.props[k];
      if (prop.type !== 'tree' && prop.type !== 'arch') continue;

      if (prop.type === 'tree' && k % 2 === 0) {
        bushPositions.push({
          x: prop.x + 0.58,
          y: prop.y + 0.16,
          z: prop.z + 0.42,
          sx: 0.72,
          sy: 0.62,
          sz: 0.72,
          rot: 0.15,
        });
      }

      for (let j = 0; j < 3; j++) {
        const angle = (j / 3) * Math.PI * 2 + k * 0.9;
        const dist = 0.68 + hash01(k * 17 + j * 3.1) * 0.25;
        flowerPositions.push({
          x: prop.x + Math.cos(angle) * dist,
          y: prop.y + 0.035,
          z: prop.z + Math.sin(angle) * dist,
          s: 0.9,
          color: flowerColors[(j + k) % 3],
        });
      }
    }

    if (flowerPositions.length > 0) {
      const flowerGeo = GeometryCache.getOrCreate(
        'foliage:flower-dot',
        () => new THREE.SphereGeometry(0.055, 10, 8)
      );
      const flowerMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.85,
        metalness: 0.0,
        flatShading: false,
      });
      const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerPositions.length);
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      for (let i = 0; i < flowerPositions.length; i++) {
        const f = flowerPositions[i];
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(f.s, f.s * 0.75, f.s);
        dummy.updateMatrix();
        flowerInst.setMatrixAt(i, dummy.matrix);
        color.setHex(f.color);
        flowerInst.setColorAt(i, color);
      }
      flowerInst.instanceMatrix.needsUpdate = true;
      if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
      parent.add(flowerInst);
    }

    if (bushPositions.length > 0) {
      const bushGeo = GeometryCache.getOrCreate('foliage:bush-rounded', () =>
        applyVerticalGradient(
          new RoundedBoxGeometry(0.64, 0.46, 0.64, 2, 0.14),
          -0.23,
          0.23,
          BUSH_PALETTE.base,
          BUSH_PALETTE.top
        )
      );
      const bushMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.85,
        metalness: 0.0,
        flatShading: false,
      });
      const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, bushPositions.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < bushPositions.length; i++) {
        const b = bushPositions[i];
        dummy.position.set(b.x, b.y, b.z);
        dummy.rotation.set(0, b.rot, 0);
        dummy.scale.set(b.sx, b.sy, b.sz);
        dummy.updateMatrix();
        bushInst.setMatrixAt(i, dummy.matrix);
      }
      bushInst.instanceMatrix.needsUpdate = true;
      bushInst.castShadow = true;
      bushInst.receiveShadow = true;
      parent.add(bushInst);
    }

    // Layered instanced forest perimeter + gentle stepped limestone ridges
    this.scatterForestPerimeter(def, parent);
  },

  /**
   * Frames the outer perimeter of every level's walkable space with a layered ring of
   * instanced soft-cuboid trees, smooth cone pines, and gentle stepped limestone ridges.
   */
  scatterForestPerimeter(def: LevelDefinition, parent: THREE.Group): void {
    if (def.platforms.length === 0) return;

    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const p of def.platforms) {
      minX = Math.min(minX, p.x - p.width * 0.5);
      maxX = Math.max(maxX, p.x + p.width * 0.5);
      minZ = Math.min(minZ, p.z - p.depth * 0.5);
      maxZ = Math.max(maxZ, p.z + p.depth * 0.5);
    }

    const isInsideWalkable = (x: number, z: number, pad = 1.4): boolean => {
      for (const p of def.platforms) {
        if (
          Math.abs(x - p.x) <= p.width * 0.5 + pad &&
          Math.abs(z - p.z) <= p.depth * 0.5 + pad
        ) {
          return true;
        }
      }
      return false;
    };

    const treeEntries: Array<{
      x: number;
      y: number;
      z: number;
      scale: number;
      ry: number;
      kind: TreePaletteKind;
    }> = [];
    const coverEntries: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      ry: number;
    }> = [];
    const ridgeEntries: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      ry: number;
    }> = [];

    const kinds: TreePaletteKind[] = ['teal', 'amber', 'coral', 'pine'];
    const outerMinX = minX - 13;
    const outerMaxX = maxX + 13;
    const outerMinZ = minZ - 13;
    const outerMaxZ = maxZ + 10;
    const step = 4.6;

    let idx = 0;
    for (let gx = outerMinX; gx <= outerMaxX; gx += step) {
      for (let gz = outerMinZ; gz <= outerMaxZ; gz += step) {
        idx++;
        const jx = (hash01(idx * 13.7 + gx) - 0.5) * 1.4;
        const jz = (hash01(idx * 29.3 + gz) - 0.5) * 1.4;
        const tx = gx + jx;
        const tz = gz + jz;

        if (isInsideWalkable(tx, tz, 1.5)) continue;
        // Keep foreground camera sightline near spawn and exit corridor open
        if (tz > maxZ + 1.5 && Math.abs(tx - def.spawn.x) < 5.5) continue;
        if (tz < minZ - 0.5 && Math.abs(tx) < 3.2) continue;

        const nearClearing = isInsideWalkable(tx, tz, 4.8);
        if (nearClearing) {
          // Sparse framing trees along the path & clearing edge
          if (idx % 2 === 0) {
            treeEntries.push({
              x: tx,
              y: -0.35,
              z: tz,
              scale: 0.95 + hash01(idx * 7.1) * 0.35,
              ry: hash01(idx * 19.3) * Math.PI * 2,
              kind: kinds[idx % kinds.length],
            });
          } else {
            // Gentle stepped limestone ridge along the inner edge
            ridgeEntries.push({
              x: tx,
              y: -0.15,
              z: tz,
              sx: 1.4 + hash01(idx * 3.1) * 0.7,
              sy: 0.7 + hash01(idx * 5.7) * 0.5,
              sz: 1.2 + hash01(idx * 8.9) * 0.6,
              ry: (idx % 4) * 0.25,
            });
          }
        } else {
          // Lush green cover mounds filling the outer forest expanse cleanly
          coverEntries.push({
            x: tx,
            y: 0.35 + hash01(idx * 4.3) * 0.4,
            z: tz,
            sx: 1.0 + hash01(idx * 6.1) * 0.35,
            sy: 0.85 + hash01(idx * 9.3) * 0.45,
            sz: 1.0 + hash01(idx * 11.7) * 0.35,
            ry: hash01(idx * 15.1) * Math.PI * 0.5,
          });
        }
      }
    }

    if (coverEntries.length > 0) {
      const coverGeo = GeometryCache.getOrCreate('forest:lush-cover', () =>
        applyVerticalGradient(
          new RoundedBoxGeometry(4.4, 2.2, 4.4, 2, 0.65),
          -1.1,
          1.1,
          0x245943,
          0x68b84e
        )
      );
      const coverMat = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.85,
        metalness: 0.0,
        flatShading: false,
      });
      const coverInst = new THREE.InstancedMesh(coverGeo, coverMat, coverEntries.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < coverEntries.length; i++) {
        const c = coverEntries[i];
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, c.ry, 0);
        dummy.scale.set(c.sx, c.sy, c.sz);
        dummy.updateMatrix();
        coverInst.setMatrixAt(i, dummy.matrix);
      }
      coverInst.instanceMatrix.needsUpdate = true;
      coverInst.castShadow = false;
      coverInst.receiveShadow = true;
      parent.add(coverInst);
    }

    if (ridgeEntries.length > 0) {
      const ridgeGeo = GeometryCache.getOrCreate(
        'forest:ridge-block',
        () => new RoundedBoxGeometry(1.6, 0.8, 1.4, 2, 0.14)
      );
      const ridgeMat = MaterialLibrary.getLimestoneCliffMaterial(-0.6, 0.8);
      const ridgeInst = new THREE.InstancedMesh(ridgeGeo, ridgeMat, ridgeEntries.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < ridgeEntries.length; i++) {
        const r = ridgeEntries[i];
        dummy.position.set(r.x, r.y, r.z);
        dummy.rotation.set(0, r.ry, 0);
        dummy.scale.set(r.sx, r.sy, r.sz);
        dummy.updateMatrix();
        ridgeInst.setMatrixAt(i, dummy.matrix);
      }
      ridgeInst.instanceMatrix.needsUpdate = true;
      ridgeInst.castShadow = true;
      ridgeInst.receiveShadow = true;
      parent.add(ridgeInst);
    }

    if (treeEntries.length === 0) return;

    // Instanced trunks for all perimeter trees
    const trunkGeo = GeometryCache.getOrCreate('tree:trunk', () => {
      const g = new THREE.CylinderGeometry(0.13, 0.17, 1.35, 16);
      g.translate(0, 0.675, 0);
      return g;
    });
    const trunkInst = new THREE.InstancedMesh(
      trunkGeo,
      MaterialLibrary.getWoodMaterial(),
      treeEntries.length
    );
    const dummy = new THREE.Object3D();
    for (let i = 0; i < treeEntries.length; i++) {
      const t = treeEntries[i];
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.ry, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
    }
    trunkInst.instanceMatrix.needsUpdate = true;
    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    parent.add(trunkInst);

    const canopyMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });

    // Instanced canopies per tree palette kind
    for (const kind of kinds) {
      const subset = treeEntries.filter((t) => t.kind === kind);
      if (subset.length === 0) continue;
      const pal = TREE_CANOPY_PALETTES[kind];

      if (kind === 'pine') {
        const coneSpecs = [
          { key: 'tree:pine-c1', r: 0.88, h: 1.05, y: 1.5 },
          { key: 'tree:pine-c2', r: 0.68, h: 0.9, y: 2.1 },
          { key: 'tree:pine-c3', r: 0.46, h: 0.75, y: 2.62 },
        ];
        for (const spec of coneSpecs) {
          const geo = GeometryCache.getOrCreate(spec.key, () =>
            applyVerticalGradient(
              new THREE.ConeGeometry(spec.r, spec.h, 18),
              -spec.h * 0.5,
              spec.h * 0.5,
              pal.base,
              pal.top
            )
          );
          const inst = new THREE.InstancedMesh(geo, canopyMat, subset.length);
          for (let i = 0; i < subset.length; i++) {
            const t = subset[i];
            dummy.position.set(t.x, t.y + spec.y * t.scale, t.z);
            dummy.rotation.set(0, t.ry, 0);
            dummy.scale.setScalar(t.scale);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
          inst.castShadow = true;
          inst.receiveShadow = true;
          parent.add(inst);
        }
      } else {
        const blockSpecs = [
          { key: `tree:${kind}:b1`, w: 1.24, h: 0.68, d: 1.16, r: 0.14, ox: 0.06, oy: 1.55, oz: -0.04 },
          { key: `tree:${kind}:b2`, w: 0.96, h: 0.58, d: 0.94, r: 0.12, ox: -0.16, oy: 2.04, oz: 0.1 },
          { key: `tree:${kind}:b3`, w: 0.68, h: 0.48, d: 0.68, r: 0.1, ox: 0.08, oy: 2.42, oz: -0.02 },
        ];
        for (const b of blockSpecs) {
          const geo = GeometryCache.getOrCreate(b.key, () =>
            applyVerticalGradient(
              new RoundedBoxGeometry(b.w, b.h, b.d, 2, b.r),
              -b.h * 0.5,
              b.h * 0.5,
              pal.base,
              pal.top
            )
          );
          const inst = new THREE.InstancedMesh(geo, canopyMat, subset.length);
          for (let i = 0; i < subset.length; i++) {
            const t = subset[i];
            const cos = Math.cos(t.ry);
            const sin = Math.sin(t.ry);
            const wx = t.x + (b.ox * cos - b.oz * sin) * t.scale;
            const wz = t.z + (b.ox * sin + b.oz * cos) * t.scale;
            dummy.position.set(wx, t.y + b.oy * t.scale, wz);
            dummy.rotation.set(0, t.ry, 0);
            dummy.scale.setScalar(t.scale);
            dummy.updateMatrix();
            inst.setMatrixAt(i, dummy.matrix);
          }
          inst.instanceMatrix.needsUpdate = true;
          inst.castShadow = true;
          inst.receiveShadow = true;
          parent.add(inst);
        }
      }
    }
  },

  /**
   * Minimalist soft-geometric trees:
   * - Smooth cylindrical trunk
   * - Either 2-3 asymmetrically stacked RoundedBoxGeometry canopies (Teal, Golden-Amber, Coral)
   *   OR 2-3 stacked smooth ConeGeometry pines in Deep Teal.
   */
  createTree(windUniform: { value: number }, variantSeed = 0): THREE.Group {
    const tree = new THREE.Group();
    const kinds: TreePaletteKind[] = ['teal', 'amber', 'coral', 'pine'];
    const kind = kinds[Math.abs(Math.round(variantSeed)) % kinds.length];
    const pal = TREE_CANOPY_PALETTES[kind];

    const trunkGeo = GeometryCache.getOrCreate('tree:trunk', () => {
      const g = new THREE.CylinderGeometry(0.13, 0.17, 1.35, 16);
      g.translate(0, 0.675, 0);
      return g;
    });
    const trunkMat = MaterialLibrary.getWoodMaterial();
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tree.add(trunk);

    const canopyMat = getSharedTreeCanopyMaterial(windUniform);

    if (kind === 'pine') {
      // Smooth ConeGeometry Pine: 3 stacked smooth cones (18 radial segments)
      const coneSpecs = [
        { key: 'tree:pine-c1', r: 0.88, h: 1.05, y: 1.5, x: 0.02, z: -0.02 },
        { key: 'tree:pine-c2', r: 0.68, h: 0.9, y: 2.1, x: -0.02, z: 0.02 },
        { key: 'tree:pine-c3', r: 0.46, h: 0.75, y: 2.62, x: 0.0, z: 0.0 },
      ];
      for (const spec of coneSpecs) {
        const geo = GeometryCache.getOrCreate(spec.key, () =>
          applyVerticalGradient(
            new THREE.ConeGeometry(spec.r, spec.h, 18),
            -spec.h * 0.5,
            spec.h * 0.5,
            pal.base,
            pal.top
          )
        );
        const cone = new THREE.Mesh(geo, canopyMat);
        cone.position.set(spec.x, spec.y, spec.z);
        cone.castShadow = true;
        cone.receiveShadow = true;
        tree.add(cone);
      }
    } else {
      // Asymmetrically stacked RoundedBoxGeometry canopies (segments: 2)
      const blockSpecs = [
        { key: `tree:${kind}:b1`, w: 1.24, h: 0.68, d: 1.16, r: 0.14, x: 0.06, y: 1.55, z: -0.04, ry: 0.08 },
        { key: `tree:${kind}:b2`, w: 0.96, h: 0.58, d: 0.94, r: 0.12, x: -0.18, y: 2.04, z: 0.12, ry: -0.06 },
        { key: `tree:${kind}:b3`, w: 0.68, h: 0.48, d: 0.68, r: 0.1, x: 0.1, y: 2.42, z: -0.02, ry: 0.1 },
      ];
      for (const b of blockSpecs) {
        const geo = GeometryCache.getOrCreate(b.key, () =>
          applyVerticalGradient(
            new RoundedBoxGeometry(b.w, b.h, b.d, 2, b.r),
            -b.h * 0.5,
            b.h * 0.5,
            pal.base,
            pal.top
          )
        );
        const mesh = new THREE.Mesh(geo, canopyMat);
        mesh.position.set(b.x, b.y, b.z);
        mesh.rotation.y = b.ry;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        tree.add(mesh);
      }
    }

    return tree;
  },
};
