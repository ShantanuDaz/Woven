import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type {
  BridgeDef,
  DistantSceneryDef,
  LevelDefinition,
  PlatformDef,
  PropDef,
} from '../core/types';
import { GeometryCache } from '../graphics/GeometryCache';
import { MaterialLibrary } from '../graphics/MaterialLibrary';
import { FoliageScatter } from './FoliageScatter';

/**
 * Builds Grounded Soft-Geometric Forest Terrain:
 * 1. Continuous expansive base grass/earth terrain plane extending beyond camera edges
 * 2. Grounded stepped RoundedBoxGeometry (segments: 2) limestone terraces & grass plateaus
 * 3. Recessed turquoise forest streams (#1CA3C4) + 4-5 plank rounded cedar bridges (#9E6240)
 * 4. Semicircular 9-block stone arches & cylindrical glass-and-brass Stasis Pods
 */
export const IslandBuilder = {
  buildGroundedTerrain(def: LevelDefinition): THREE.Group {
    const group = new THREE.Group();

    // Expansive continuous grass/earth plane so no empty void is ever visible
    const groundGeo = GeometryCache.getOrCreate('terrain:base-plane', () => {
      const g = new THREE.PlaneGeometry(240, 240);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const groundMat = MaterialLibrary.getGrassMaterial(-1.2, 0.35);
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.position.y = -0.35;
    ground.receiveShadow = true;
    group.add(ground);

    // Recessed turquoise forest streams (#1CA3C4) beneath bridges
    if (def.bridges && def.bridges.length > 0) {
      const waterMat = MaterialLibrary.getAetherWaterMaterial();
      const bankMat = MaterialLibrary.getFlagstoneMaterial();
      const streamGeo = GeometryCache.getOrCreate(
        'terrain:forest-stream',
        () => new RoundedBoxGeometry(26, 0.14, 2.2, 2, 0.04)
      );
      const bankGeo = GeometryCache.getOrCreate(
        'terrain:stream-bank',
        () => new RoundedBoxGeometry(26.4, 0.16, 0.45, 2, 0.05)
      );

      for (const b of def.bridges) {
        const cx = (b.from.x + b.to.x) * 0.5;
        const cz = (b.from.z + b.to.z) * 0.5;
        const cy = Math.min(b.from.y, b.to.y) - 0.32;
        const stream = new THREE.Mesh(streamGeo, waterMat);
        stream.position.set(cx, cy, cz);
        stream.receiveShadow = true;

        const bankN = new THREE.Mesh(bankGeo, bankMat);
        bankN.position.set(cx, cy + 0.02, cz - 1.2);
        bankN.receiveShadow = true;
        const bankS = new THREE.Mesh(bankGeo, bankMat);
        bankS.position.set(cx, cy + 0.02, cz + 1.2);
        bankS.receiveShadow = true;

        group.add(stream, bankN, bankS);
      }
    }

    return group;
  },

  buildIsland(p: PlatformDef): THREE.Group {
    const group = new THREE.Group();
    const minDim = Math.min(p.width, p.depth);
    // Grounded base extends smoothly down into the continuous terrain (-0.38)
    const baseBottom = -0.45;
    const totalRise = Math.max(0.45, p.y - baseBottom);
    const cliffMat = MaterialLibrary.getLimestoneCliffMaterial(baseBottom, p.y);

    // Layer 1: Grounded stepped RoundedBoxGeometry (segments: 2) limestone terrace
    const skirtHeight = totalRise;
    const skirtRadius = Math.min(0.14, minDim * 0.06);
    const skirtGeo = GeometryCache.getOrCreate(
      `terrace-base:${p.width.toFixed(2)}:${skirtHeight.toFixed(2)}:${p.depth.toFixed(2)}:${skirtRadius.toFixed(2)}`,
      () => new RoundedBoxGeometry(p.width + 0.35, skirtHeight, p.depth + 0.35, 2, skirtRadius)
    );
    const skirtMesh = new THREE.Mesh(skirtGeo, cliffMat);
    skirtMesh.position.y = -skirtHeight * 0.5 - 0.12;
    skirtMesh.castShadow = true;
    skirtMesh.receiveShadow = true;
    group.add(skirtMesh);

    // Layer 2: Smooth rounded grass plateau (or stone slab when trimColor is omitted)
    const deckHeight = 0.34;
    const deckRadius = Math.min(0.1, minDim * 0.04);
    const deckGeo = GeometryCache.getOrCreate(
      `deck:${p.width.toFixed(2)}:${deckHeight}:${p.depth.toFixed(2)}:${deckRadius.toFixed(2)}`,
      () => new RoundedBoxGeometry(p.width, deckHeight, p.depth, 2, deckRadius)
    );
    const deckMat =
      p.trimColor !== undefined
        ? MaterialLibrary.getGrassMaterial(p.y - 0.35, p.y + 0.15)
        : MaterialLibrary.getRuinsStoneMaterial();
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = -deckHeight * 0.5;
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    const flagstoneMat = MaterialLibrary.getFlagstoneMaterial();
    const sandyMat = MaterialLibrary.getSandyOchreMaterial();
    const terracottaMat = MaterialLibrary.getTerracottaMaterial();
    const copingMat = MaterialLibrary.getRuinsStoneMaterial();

    // Clean stepped side terrace ledge on larger islands
    if (p.width >= 10 && p.depth >= 8) {
      const grassMat = MaterialLibrary.getGrassMaterial(p.y - 0.35, p.y + 0.25);
      const stepW = p.width * 0.26;
      const stepD = p.depth * 0.28;
      const stepBlockGeo = GeometryCache.getOrCreate(
        `terrace-step:${stepW.toFixed(2)}:${stepD.toFixed(2)}`,
        () => new RoundedBoxGeometry(stepW, 0.42, stepD, 2, 0.08)
      );
      const stepGrassGeo = GeometryCache.getOrCreate(
        `terrace-grass:${stepW.toFixed(2)}:${stepD.toFixed(2)}`,
        () => new RoundedBoxGeometry(stepW * 0.98, 0.16, stepD * 0.98, 2, 0.06)
      );
      const stepBlock = new THREE.Mesh(stepBlockGeo, cliffMat);
      stepBlock.position.set(-p.width * 0.34, 0.12, p.depth * 0.26);
      stepBlock.castShadow = true;
      stepBlock.receiveShadow = true;
      const stepGrass = new THREE.Mesh(stepGrassGeo, grassMat);
      stepGrass.position.set(-p.width * 0.34, 0.34, p.depth * 0.26);
      stepGrass.castShadow = true;
      stepGrass.receiveShadow = true;
      group.add(stepBlock, stepGrass);

      // Raised stone-stepped shrine tier (back center)
      const tierW = p.width * 0.42;
      const tierD = p.depth * 0.22;
      const tier1Geo = GeometryCache.getOrCreate(
        `shrine-t1:${tierW.toFixed(2)}:${tierD.toFixed(2)}`,
        () => new RoundedBoxGeometry(tierW, 0.18, tierD, 2, 0.06)
      );
      const tier1 = new THREE.Mesh(tier1Geo, flagstoneMat);
      tier1.position.set(0, 0.08, -p.depth * 0.28);
      tier1.castShadow = true;
      tier1.receiveShadow = true;

      const tier2Geo = GeometryCache.getOrCreate(
        `shrine-t2:${(tierW * 0.72).toFixed(2)}:${(tierD * 0.68).toFixed(2)}`,
        () => new RoundedBoxGeometry(tierW * 0.72, 0.16, tierD * 0.68, 2, 0.06)
      );
      const tier2 = new THREE.Mesh(tier2Geo, copingMat);
      tier2.position.set(0, 0.2, -p.depth * 0.3);
      tier2.castShadow = true;
      tier2.receiveShadow = true;
      group.add(tier1, tier2);

      // Neat slightly raised rounded ochre stone path tiles (#D9A760) via InstancedMesh
      const tilePositions: Array<{ x: number; z: number; sx: number; sz: number }> = [];
      const mainCount = Math.max(4, Math.floor((p.depth * 0.66) / 1.02));
      const startZ = p.depth * 0.38;
      for (let i = 0; i < mainCount; i++) {
        const tz = startZ - i * 1.02;
        tilePositions.push({ x: -0.5, z: tz, sx: 0.96, sz: 0.96 });
        tilePositions.push({ x: 0.5, z: tz, sx: 0.96, sz: 0.96 });
      }
      const eastCount = Math.max(2, Math.floor((p.width * 0.44) / 1.02));
      for (let i = 1; i <= eastCount; i++) {
        const tx = 0.5 + i * 1.02;
        tilePositions.push({ x: tx, z: -0.35, sx: 0.96, sz: 0.96 });
        tilePositions.push({ x: tx, z: 0.65, sx: 0.96, sz: 0.96 });
      }

      const tileGeo = GeometryCache.getOrCreate(
        'path:ochre-tile',
        () => new RoundedBoxGeometry(0.96, 0.08, 0.96, 2, 0.04)
      );
      const tileInst = new THREE.InstancedMesh(tileGeo, sandyMat, tilePositions.length);
      const dummy = new THREE.Object3D();
      for (let i = 0; i < tilePositions.length; i++) {
        const tp = tilePositions[i];
        dummy.position.set(tp.x, 0.025, tp.z);
        dummy.scale.set(tp.sx, 1, tp.sz);
        dummy.updateMatrix();
        tileInst.setMatrixAt(i, dummy.matrix);
      }
      tileInst.instanceMatrix.needsUpdate = true;
      tileInst.receiveShadow = true;
      tileInst.castShadow = true;
      group.add(tileInst);
    }

    if (p.width >= 12) {
      // Recessed Turquoise Water Canal (#1CA3C4) with clean rounded flagstone coping
      const waterMat = MaterialLibrary.getAetherWaterMaterial();
      const channelLen = p.depth * 0.68;
      const channelX = -p.width * 0.27;
      const rimGeo = GeometryCache.getOrCreate(
        `canal-rim:${channelLen.toFixed(2)}`,
        () => new RoundedBoxGeometry(1.42, 0.1, channelLen + 0.28, 2, 0.05)
      );
      const rim = new THREE.Mesh(rimGeo, flagstoneMat);
      rim.position.set(channelX, 0.01, 0);
      rim.receiveShadow = true;

      const waterGeo = GeometryCache.getOrCreate(
        `canal-water:${channelLen.toFixed(2)}`,
        () => new RoundedBoxGeometry(1.06, 0.08, channelLen, 2, 0.02)
      );
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.set(channelX, 0.025, 0);
      group.add(rim, water);
    }

    // Subtle terracotta corner accent on non-grass ruin platforms
    if (p.trimColor === undefined) {
      const trimGeo = GeometryCache.getOrCreate(
        `ruin-trim:${p.width.toFixed(2)}:${p.depth.toFixed(2)}`,
        () => new RoundedBoxGeometry(p.width * 0.92, 0.06, p.depth * 0.92, 2, 0.03)
      );
      const trim = new THREE.Mesh(trimGeo, terracottaMat);
      trim.position.y = 0.015;
      trim.receiveShadow = true;
      group.add(trim);
    }

    group.position.set(p.x, p.y, p.z);
    return group;
  },

  buildBridge(bridge: BridgeDef): THREE.Group {
    const group = new THREE.Group();
    const dx = bridge.to.x - bridge.from.x;
    const dy = bridge.to.y - bridge.from.y;
    const dz = bridge.to.z - bridge.from.z;
    const dist = Math.hypot(dx, dz);
    // Clean 4-5 plank rounded cedar bridge (#9E6240)
    const plankCount = Math.max(4, Math.min(5, Math.round(dist / 0.65) || 5));
    const width = bridge.width ?? 1.25;
    const plankDepth = Math.min(0.46, Math.max(0.32, (dist / plankCount) * 0.82));

    const cedarMat = MaterialLibrary.getWoodMaterial();
    const darkWoodMat = MaterialLibrary.getDarkWoodMaterial();

    const plankGeo = GeometryCache.getOrCreate(
      `bridge:plank:${width.toFixed(2)}:${plankDepth.toFixed(2)}`,
      () => new RoundedBoxGeometry(width, 0.13, plankDepth, 2, 0.045)
    );
    const yaw = Math.atan2(dx, dz);
    const perpX = Math.cos(yaw);
    const perpZ = -Math.sin(yaw);

    for (let i = 0; i < plankCount; i++) {
      const t = (i + 0.5) / plankCount;
      const plank = new THREE.Mesh(plankGeo, cedarMat);
      plank.position.set(
        bridge.from.x + dx * t,
        bridge.from.y + dy * t - 0.02 + Math.sin(t * Math.PI) * 0.1,
        bridge.from.z + dz * t
      );
      plank.rotation.y = yaw;
      plank.castShadow = true;
      plank.receiveShadow = true;
      group.add(plank);
    }

    // Clean rounded cedar posts & side rails
    const postGeo = GeometryCache.getOrCreate(
      'bridge:post',
      () => new RoundedBoxGeometry(0.16, 0.48, 0.16, 2, 0.05)
    );
    const railGeo = GeometryCache.getOrCreate(
      `bridge:rail:${dist.toFixed(2)}`,
      () => new RoundedBoxGeometry(0.1, 0.1, dist + 0.18, 2, 0.04)
    );

    for (const side of [-1, 1]) {
      const offset = side * (width * 0.5 + 0.04);
      for (const end of [bridge.from, bridge.to]) {
        const post = new THREE.Mesh(postGeo, darkWoodMat);
        post.position.set(end.x + perpX * offset, end.y + 0.2, end.z + perpZ * offset);
        post.castShadow = true;
        group.add(post);
      }
      const rail = new THREE.Mesh(railGeo, cedarMat);
      rail.position.set(
        bridge.from.x + dx * 0.5 + perpX * offset,
        bridge.from.y + dy * 0.5 + 0.32,
        bridge.from.z + dz * 0.5 + perpZ * offset
      );
      rail.rotation.y = yaw;
      rail.castShadow = true;
      group.add(rail);
    }

    return group;
  },

  buildProp(prop: PropDef, windUniform: { value: number }): THREE.Group {
    const group = new THREE.Group();
    const stoneMat = MaterialLibrary.getRuinsStoneMaterial();
    const flagstoneMat = MaterialLibrary.getFlagstoneMaterial();
    const terracottaMat = MaterialLibrary.getTerracottaMaterial();
    const brassMat = MaterialLibrary.getBrassMaterial();
    const scale = prop.scale ?? 1;

    switch (prop.type) {
      case 'tree': {
        const variantSeed = Math.abs(Math.round(prop.x * 3 + prop.z * 5));
        group.add(FoliageScatter.createTree(windUniform, variantSeed));
        break;
      }
      case 'pillar': {
        const baseGeo = GeometryCache.getOrCreate(
          'prop:pillar-base',
          () => new RoundedBoxGeometry(0.9, 0.28, 0.9, 2, 0.06)
        );
        const shaftGeo = GeometryCache.getOrCreate(
          'prop:pillar-shaft',
          () => new THREE.CylinderGeometry(0.28, 0.32, 1.8, 16)
        );
        const capGeo = GeometryCache.getOrCreate(
          'prop:pillar-cap',
          () => new RoundedBoxGeometry(0.84, 0.24, 0.84, 2, 0.06)
        );
        const base = new THREE.Mesh(baseGeo, flagstoneMat);
        base.position.y = 0.14;
        const shaft = new THREE.Mesh(shaftGeo, stoneMat);
        shaft.position.y = 1.15;
        shaft.castShadow = shaft.receiveShadow = true;
        const cap = new THREE.Mesh(capGeo, terracottaMat);
        cap.position.y = 2.15;
        cap.castShadow = true;
        group.add(base, shaft, cap);
        break;
      }
      case 'arch': {
        // Semicircular stone arch built from 7-9 rounded blocks
        const blockCount = 9;
        const archRadius = 1.35;
        const blockGeo = GeometryCache.getOrCreate(
          'prop:arch-block',
          () => new RoundedBoxGeometry(0.56, 0.56, 0.62, 2, 0.08)
        );
        const baseGeo = GeometryCache.getOrCreate(
          'prop:arch-base',
          () => new RoundedBoxGeometry(0.68, 0.95, 0.68, 2, 0.08)
        );
        for (const side of [-1, 1]) {
          const base = new THREE.Mesh(baseGeo, stoneMat);
          base.position.set(side * archRadius, 0.475, 0);
          base.castShadow = base.receiveShadow = true;
          group.add(base);
        }
        for (let i = 0; i < blockCount; i++) {
          const theta = (i / (blockCount - 1)) * Math.PI;
          const bx = Math.cos(theta) * archRadius;
          const by = 0.98 + Math.sin(theta) * archRadius;
          const block = new THREE.Mesh(blockGeo, i === 4 ? flagstoneMat : stoneMat);
          block.position.set(bx, by, 0);
          block.rotation.z = theta - Math.PI * 0.5;
          block.castShadow = block.receiveShadow = true;
          group.add(block);
        }
        break;
      }
      case 'ruinWall': {
        const wallGeo = GeometryCache.getOrCreate(
          'prop:ruin-wall',
          () => new RoundedBoxGeometry(2.4, 1.3, 0.45, 2, 0.07)
        );
        const copingGeo = GeometryCache.getOrCreate(
          'prop:ruin-coping',
          () => new RoundedBoxGeometry(2.5, 0.18, 0.54, 2, 0.05)
        );
        const wall = new THREE.Mesh(wallGeo, stoneMat);
        wall.position.y = 0.65;
        wall.castShadow = wall.receiveShadow = true;
        const coping = new THREE.Mesh(copingGeo, terracottaMat);
        coping.position.y = 1.38;
        coping.castShadow = true;
        group.add(wall, coping);
        break;
      }
      case 'gear': {
        const rimGeo = GeometryCache.getOrCreate(
          'prop:gear',
          () => new THREE.CylinderGeometry(0.85, 0.85, 0.18, 20)
        );
        const rim = new THREE.Mesh(rimGeo, brassMat);
        rim.rotation.x = 0.35;
        rim.position.y = 0.12;
        rim.castShadow = true;
        group.add(rim);
        break;
      }
      case 'steppingStone': {
        const sGeo = GeometryCache.getOrCreate(
          'prop:stepping-stone',
          () => new RoundedBoxGeometry(0.95, 0.14, 0.78, 2, 0.06)
        );
        const s = new THREE.Mesh(sGeo, flagstoneMat);
        s.position.y = 0.035;
        s.receiveShadow = true;
        group.add(s);
        break;
      }
      case 'stasisPod': {
        // Tall smooth cylindrical glass-and-brass capsule (opacity: 0.35, transmission: 0, depthWrite: false)
        const plinthGeo = GeometryCache.getOrCreate(
          'prop:pod-plinth',
          () => new THREE.CylinderGeometry(0.76, 0.86, 0.28, 20)
        );
        const brassRingGeo = GeometryCache.getOrCreate(
          'prop:pod-ring',
          () => new THREE.CylinderGeometry(0.72, 0.72, 0.08, 20)
        );
        const glassCylGeo = GeometryCache.getOrCreate(
          'prop:pod-glass-cyl',
          () => new THREE.CylinderGeometry(0.66, 0.66, 1.35, 20)
        );
        const glassCapGeo = GeometryCache.getOrCreate(
          'prop:pod-glass-cap',
          () => new THREE.SphereGeometry(0.66, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)
        );
        const sleeperBodyGeo = GeometryCache.getOrCreate(
          'prop:pod-sleeper-body',
          () => new THREE.CapsuleGeometry(0.18, 0.36, 6, 12)
        );
        const sleeperHeadGeo = GeometryCache.getOrCreate(
          'prop:pod-sleeper-head',
          () => new RoundedBoxGeometry(0.28, 0.26, 0.26, 2, 0.08)
        );

        const plinth = new THREE.Mesh(plinthGeo, stoneMat);
        plinth.position.y = 0.14;
        plinth.castShadow = plinth.receiveShadow = true;

        const lowerRing = new THREE.Mesh(brassRingGeo, brassMat);
        lowerRing.position.y = 0.3;
        const upperRing = new THREE.Mesh(brassRingGeo, brassMat);
        upperRing.position.y = 1.65;

        const glassMat = MaterialLibrary.getStasisGlassMaterial();
        const glassCyl = new THREE.Mesh(glassCylGeo, glassMat);
        glassCyl.position.y = 0.98;
        const glassCap = new THREE.Mesh(glassCapGeo, glassMat);
        glassCap.position.y = 1.65;

        const sleeperMat = new THREE.MeshStandardMaterial({
          color: 0xe8b896,
          roughness: 0.85,
          metalness: 0.0,
        });
        const cloakMat = new THREE.MeshStandardMaterial({
          color: 0xe85d4a,
          roughness: 0.85,
          metalness: 0.0,
        });
        const sleeperBody = new THREE.Mesh(sleeperBodyGeo, cloakMat);
        sleeperBody.position.y = 0.62;
        const sleeperHead = new THREE.Mesh(sleeperHeadGeo, sleeperMat);
        sleeperHead.position.y = 1.05;

        group.add(plinth, lowerRing, upperRing, sleeperBody, sleeperHead, glassCyl, glassCap);
        break;
      }
      case 'openStasisPod': {
        const plinthGeo = GeometryCache.getOrCreate(
          'prop:pod-plinth',
          () => new THREE.CylinderGeometry(0.76, 0.86, 0.28, 20)
        );
        const brassRingGeo = GeometryCache.getOrCreate(
          'prop:pod-ring',
          () => new THREE.CylinderGeometry(0.72, 0.72, 0.08, 20)
        );
        const openCylGeo = GeometryCache.getOrCreate(
          'prop:pod-open-cyl',
          () => new THREE.CylinderGeometry(0.66, 0.66, 0.9, 18, 1, true, 0, Math.PI * 1.2)
        );
        const plinth = new THREE.Mesh(plinthGeo, stoneMat);
        plinth.position.y = 0.14;
        plinth.castShadow = plinth.receiveShadow = true;
        const brassRim = new THREE.Mesh(brassRingGeo, brassMat);
        brassRim.position.y = 0.3;
        const glassMat = MaterialLibrary.getStasisGlassMaterial();
        const openShell = new THREE.Mesh(openCylGeo, glassMat);
        openShell.position.y = 0.75;
        openShell.rotation.y = Math.PI * 0.6;
        group.add(plinth, brassRim, openShell);
        break;
      }
      case 'rootArch': {
        const woodMat = MaterialLibrary.getDarkWoodMaterial();
        const glowMat = MaterialLibrary.getRootGlowMaterial();
        for (const side of [-1, 1]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 1.45, 0, 0),
            new THREE.Vector3(side * 1.15, 1.45, 0.15 * side),
            new THREE.Vector3(side * 0.35, 2.35, 0),
            new THREE.Vector3(0, 2.55, 0),
          ]);
          const rootMesh = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 10, 0.14, 8, false),
            woodMat
          );
          rootMesh.castShadow = true;
          group.add(rootMesh);
        }
        const apexGeo = GeometryCache.getOrCreate(
          'prop:root-apex',
          () => new THREE.SphereGeometry(0.18, 12, 10)
        );
        const apexCrystal = new THREE.Mesh(apexGeo, glowMat);
        apexCrystal.position.set(0, 2.38, 0);
        apexCrystal.scale.set(0.85, 1.35, 0.85);
        group.add(apexCrystal);
        break;
      }
      case 'crystal': {
        const crystalMat = MaterialLibrary.getRootGlowMaterial();
        const crystalGeo = GeometryCache.getOrCreate(
          'prop:crystal-cyl',
          () => new THREE.CylinderGeometry(0.08, 0.28, 1.15, 8)
        );
        const crystal = new THREE.Mesh(crystalGeo, crystalMat);
        crystal.position.y = 0.7;
        group.add(crystal);
        break;
      }
    }

    group.position.set(prop.x, prop.y, prop.z);
    group.scale.setScalar(scale);
    if (prop.rotationY) group.rotation.y = prop.rotationY;
    return group;
  },

  buildDistantScenery(item: DistantSceneryDef): THREE.Group {
    const group = new THREE.Group();
    const cliffMat = MaterialLibrary.getLimestoneCliffMaterial(item.y - 6, item.y + 1);
    const stoneMat = MaterialLibrary.getRuinsStoneMaterial();
    const scale = item.scale ?? 1;

    if (item.kind === 'ruin') {
      const baseGeo = GeometryCache.getOrCreate(
        'distant:ruin-base',
        () => new RoundedBoxGeometry(5.2, 1.4, 4.8, 2, 0.2)
      );
      const topGeo = GeometryCache.getOrCreate(
        'distant:ruin-top',
        () => new RoundedBoxGeometry(5.6, 0.55, 5.2, 2, 0.1)
      );
      const pillarGeo = GeometryCache.getOrCreate(
        'distant:ruin-pillar',
        () => new THREE.CylinderGeometry(0.32, 0.36, 2.6, 14)
      );
      const lintelGeo = GeometryCache.getOrCreate(
        'distant:ruin-lintel',
        () => new RoundedBoxGeometry(3.2, 0.45, 0.75, 2, 0.08)
      );
      const base = new THREE.Mesh(baseGeo, cliffMat);
      base.position.y = -0.7;
      const top = new THREE.Mesh(topGeo, stoneMat);
      const pillarL = new THREE.Mesh(pillarGeo, stoneMat);
      pillarL.position.set(-1.3, 1.4, -0.4);
      const pillarR = new THREE.Mesh(pillarGeo, stoneMat);
      pillarR.position.set(1.2, 1.2, 0.5);
      const lintel = new THREE.Mesh(lintelGeo, stoneMat);
      lintel.position.set(-0.05, 2.8, 0);
      group.add(base, top, pillarL, pillarR, lintel);
    } else {
      const bodyGeo = GeometryCache.getOrCreate(
        'distant:bot-body',
        () => new RoundedBoxGeometry(1.1, 0.9, 1.0, 2, 0.16)
      );
      const eyeGeo = GeometryCache.getOrCreate(
        'distant:bot-eye',
        () => new THREE.SphereGeometry(0.16, 10, 8)
      );
      const body = new THREE.Mesh(bodyGeo, cliffMat);
      const eye = new THREE.Mesh(eyeGeo, new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      eye.position.set(0, 0.05, 0.5);
      group.add(body, eye);
    }

    group.position.set(item.x, item.y, item.z);
    group.scale.setScalar(scale);
    return group;
  },
};
