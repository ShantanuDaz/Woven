import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createAdditiveHalo } from './SceneManager';
import { PALETTE } from './Palette';
import type { PlatformRuntime } from './Physics';
import type { LevelDefinition, PropDef, TabletDef } from './types';
import { EnemyBot } from '../entities/EnemyBot';
import { Wildlife } from '../entities/Wildlife';

export interface CollectibleRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  mesh: THREE.Group;
  baseY: number;
}

export interface TabletRuntime extends TabletDef {
  mesh: THREE.Group;
  promptBadge: THREE.Mesh;
}

export interface ExitPortalRuntime {
  x: number;
  y: number;
  z: number;
  unlocked: boolean;
  group: THREE.Group;
  ringMat: THREE.MeshStandardMaterial;
  coreMesh: THREE.Mesh;
}

export interface LoadedLevel {
  platforms: PlatformRuntime[];
  platformMeshes: THREE.Group[];
  enemies: EnemyBot[];
  wildlife: Wildlife[];
  collectibles: CollectibleRuntime[];
  tablets: TabletRuntime[];
  crystals: THREE.Mesh[];
  clouds: THREE.Group[];
  exitPortal: ExitPortalRuntime;
  windUniform: { value: number };
  sporesGeo: THREE.BufferGeometry;
}

export function loadLevelIntoScene(
  def: LevelDefinition,
  parent: THREE.Group
): LoadedLevel {
  const platforms: PlatformRuntime[] = [];
  const platformMeshes: THREE.Group[] = [];
  const crystals: THREE.Mesh[] = [];

  // 1. Platforms + Floating Islands (RoundedBoxGeometry for soft specular rims)
  for (let i = 0; i < def.platforms.length; i++) {
    const p = def.platforms[i];
    const group = new THREE.Group();

    const bodyGeo = new RoundedBoxGeometry(p.width, p.height, p.depth, 2, 0.06);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: p.color,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = -p.height * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    if (p.trimColor !== undefined) {
      const trimGeo = new RoundedBoxGeometry(p.width + 0.14, 0.18, p.depth + 0.14, 2, 0.06);
      const trimMat = new THREE.MeshStandardMaterial({
        color: p.trimColor,
        roughness: 0.78,
        metalness: 0.05,
        flatShading: false,
      });
      const trim = new THREE.Mesh(trimGeo, trimMat);
      trim.position.y = -0.07;
      trim.castShadow = true;
      trim.receiveShadow = true;
      group.add(trim);
    }

    if (p.floating) {
      // Tapered stone under-slab + faceted glowing Aether root core + hanging vines
      const underGeo = new RoundedBoxGeometry(p.width * 0.72, 0.55, p.depth * 0.72, 2, 0.06);
      const under = new THREE.Mesh(underGeo, bodyMat);
      under.position.y = -p.height - 0.25;
      under.castShadow = true;
      group.add(under);

      const rootGeo = new THREE.ConeGeometry(Math.min(p.width, p.depth) * 0.3, 1.35, 5);
      rootGeo.rotateX(Math.PI);
      const rootMat = new THREE.MeshStandardMaterial({
        color: PALETTE.HERO1_ACCENT,
        emissive: PALETTE.HERO1_ACCENT,
        emissiveIntensity: 1.75,
        roughness: 0.35,
        metalness: 0.05,
        flatShading: true,
      });
      const root = new THREE.Mesh(rootGeo, rootMat);
      root.position.y = -p.height - 0.95;
      group.add(root);

      const vineMat = new THREE.MeshStandardMaterial({
        color: PALETTE.GRASS_SHADED,
        roughness: 0.85,
      });
      for (let v = 0; v < 3; v++) {
        const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 1.1 + v * 0.35, 5), vineMat);
        vine.position.set(-p.width * 0.38 + v * p.width * 0.36, -p.height * 0.65, p.depth * 0.48);
        group.add(vine);
      }
    }

    group.position.set(p.x, p.y, p.z);
    parent.add(group);
    platformMeshes.push(group);

    platforms.push({
      ...p,
      currentY: p.y,
      baseY: p.y,
      phase: i * 1.1,
    });
  }

  // 2. Instanced Grass Tufts (single draw call across all platforms)
  const tuftPositions: Array<{ x: number; y: number; z: number; s: number }> = [];
  for (const p of def.platforms) {
    const count = Math.floor((p.width * p.depth) / 4.5);
    for (let i = 0; i < count; i++) {
      const seed = Math.sin((i + 1) * 12.9898 + p.x * 78.233) * 43758.5453;
      const r1 = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 7) * 41.123 + p.z * 19.31) * 21345.67;
      const r2 = seed2 - Math.floor(seed2);

      const gx = p.x + (r1 - 0.5) * (p.width - 1.1);
      const gz = p.z + (r2 - 0.5) * (p.depth - 1.1);
      if (Math.hypot(gx - def.spawn.x, gz - def.spawn.z) < 2.2) continue;
      tuftPositions.push({ x: gx, y: p.y, z: gz, s: 0.7 + r1 * 0.6 });
    }
  }

  const windUniform = { value: 0 };

  if (tuftPositions.length > 0) {
    // 3-blade grass tuft cluster merged into a single instanced geometry
    const b1 = new THREE.ConeGeometry(0.08, 0.44, 4);
    b1.translate(0, 0.22, 0);
    const b2 = new THREE.ConeGeometry(0.07, 0.36, 4);
    b2.rotateZ(0.24);
    b2.translate(0.08, 0.17, 0.04);
    const b3 = new THREE.ConeGeometry(0.07, 0.34, 4);
    b3.rotateZ(-0.22);
    b3.translate(-0.07, 0.16, -0.05);
    const tuftGeo = mergeGeometries([b1, b2, b3]);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: def.biome.grassColor,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    bladeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = windUniform;
      shader.vertexShader = `uniform float uTime;\n${shader.vertexShader}`.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 worldBase = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float sway = sin(uTime * 2.0 + worldBase.x * 0.5 + worldBase.z * 0.35) * 0.1 * position.y;
        transformed.x += sway;
        transformed.z += sway * 0.6;`
      );
    };
    const instancedGrass = new THREE.InstancedMesh(tuftGeo, bladeMat, tuftPositions.length);
    instancedGrass.castShadow = true;
    instancedGrass.receiveShadow = true;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tuftPositions.length; i++) {
      const t = tuftPositions[i];
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.y = i * 0.9;
      dummy.scale.setScalar(t.s);
      dummy.updateMatrix();
      instancedGrass.setMatrixAt(i, dummy.matrix);
    }
    instancedGrass.instanceMatrix.needsUpdate = true;
    parent.add(instancedGrass);

    // Scattered golden wildflowers on every 4th tuft
    const flowerCount = Math.max(1, Math.floor(tuftPositions.length / 4));
    const flowerGeo = new THREE.OctahedronGeometry(0.075, 0);
    const flowerMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO2_CORE,
      roughness: 0.6,
      flatShading: true,
    });
    const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);
    for (let i = 0; i < flowerCount; i++) {
      const t = tuftPositions[i * 4];
      dummy.position.set(t.x + 0.12, t.y + 0.34 * t.s, t.z - 0.08);
      dummy.rotation.y = i;
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      flowers.setMatrixAt(i, dummy.matrix);
    }
    flowers.instanceMatrix.needsUpdate = true;
    parent.add(flowers);
  }

  // 2a. Central Ruined Aether Fountain (Courtyard centerpiece)
  const fountain = new THREE.Group();
  const fStone = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_MID, roughness: 0.78 });
  const fTrim = new THREE.MeshStandardMaterial({ color: PALETTE.TERRACOTTA, roughness: 0.78 });
  const fWater = new THREE.MeshStandardMaterial({
    color: PALETTE.AETHER_WATER,
    roughness: 0.15,
    metalness: 0.1,
  });
  const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.2, 0.42, 8), fStone);
  basinOuter.position.y = 0.21;
  basinOuter.castShadow = basinOuter.receiveShadow = true;
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, 0.36, 8), fWater);
  waterDisc.position.y = 0.22;
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 1.15, 8), fTrim);
  spout.position.y = 0.58;
  spout.castShadow = true;
  const spoutGlow = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.04, 8, 16),
    new THREE.MeshStandardMaterial({
      color: PALETTE.HERO1_CORE,
      emissive: PALETTE.HERO1_ACCENT,
      emissiveIntensity: 1.6,
    })
  );
  spoutGlow.rotation.x = Math.PI / 2;
  spoutGlow.position.y = 0.44;
  fountain.add(basinOuter, waterDisc, spout, spoutGlow);
  fountain.position.set(0, 0, -0.5);
  parent.add(fountain);

  // 2b. Floating Golden Pollen / Aether Spores (150 motes - ART_BIBLE Section 4)
  const sporeCount = 150;
  const sporePositions = new Float32Array(sporeCount * 3);
  for (let i = 0; i < sporeCount; i++) {
    sporePositions[i * 3] = (Math.random() - 0.5) * 32;
    sporePositions[i * 3 + 1] = Math.random() * 8 - 1;
    sporePositions[i * 3 + 2] = (Math.random() - 0.5) * 32 - 4;
  }
  const sporesGeo = new THREE.BufferGeometry();
  sporesGeo.setAttribute('position', new THREE.BufferAttribute(sporePositions, 3));
  const sporesMat = new THREE.PointsMaterial({
    color: PALETTE.HERO2_CORE,
    size: 0.14,
    transparent: true,
    opacity: 0.78,
  });
  parent.add(new THREE.Points(sporesGeo, sporesMat));

  // 2c. Distant Misty Monoliths & Drifting Cloud Layer Below Islands
  const monoMat = new THREE.MeshStandardMaterial({
    color: PALETTE.STONE_MID,
    roughness: 0.85,
  });
  const monoCoords = [
    [-28, -4, -26, 3.2, 12],
    [26, -3, -24, 2.8, 10],
    [-22, -5, 18, 2.5, 9],
    [28, -4, 14, 3.5, 11],
  ];
  for (const [mx, my, mz, mw, mh] of monoCoords) {
    const mono = new THREE.Mesh(new RoundedBoxGeometry(mw, mh, mw, 2, 0.06), monoMat);
    mono.position.set(mx, my, mz);
    mono.rotation.y = mx * 0.1;
    parent.add(mono);
  }

  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: PALETTE.STONE_SUNLIT,
    roughness: 0.95,
    transparent: true,
    opacity: 0.45,
  });
  const cloudSpecs = [
    [-12, -4.8, 6, 1.3],
    [14, -5.2, -4, 1.5],
    [-6, -5.8, -16, 1.6],
    [10, -4.6, 11, 1.2],
    [0, -6.2, -8, 1.8],
  ];
  for (const [cx, cy, cz, cs] of cloudSpecs) {
    const cg = new THREE.Group();
    const p1 = new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.7, 2.4, 2, 0.25), cloudMat);
    const p2 = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.85, 2.0, 2, 0.28), cloudMat);
    p2.position.set(0.8, 0.3, 0.2);
    cg.add(p1, p2);
    cg.position.set(cx, cy, cz);
    cg.scale.setScalar(cs);
    parent.add(cg);
    clouds.push(cg);
  }

  // 3. Architectural & Nature Props
  for (const prop of def.props) {
    const mesh = buildProp(prop, crystals);
    parent.add(mesh);
  }

  // 4. Enemies
  const enemies = def.enemies.map((e) => {
    const bot = new EnemyBot(e);
    parent.add(bot.group);
    parent.add(bot.shadow);
    return bot;
  });

  // 5. Wildlife
  const wildlife = def.wildlife.map((w) => {
    const animal = new Wildlife(w);
    parent.add(animal.group);
    parent.add(animal.shadow);
    return animal;
  });

  // 6. Collectibles (Resonance Shards - selective bloom > 1.5)
  const collectibles: CollectibleRuntime[] = def.collectibles.map((c) => {
    const group = new THREE.Group();
    const shardMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO2_ACCENT,
      emissive: PALETTE.HERO2_CORE,
      emissiveIntensity: 1.9,
      roughness: 0.25,
      metalness: 0.05,
      flatShading: true,
    });
    const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), shardMat);
    const halo = createAdditiveHalo(PALETTE.HERO2_CORE, 0.44, 0.28);
    group.add(shard);
    group.add(halo);
    group.position.set(c.x, c.y, c.z);
    parent.add(group);
    return {
      id: c.id,
      x: c.x,
      y: c.y,
      z: c.z,
      baseY: c.y,
      collected: false,
      mesh: group,
    };
  });

  // 7. World Tablets (RoundedBoxGeometry + glowing Aether rune)
  const tablets: TabletRuntime[] = def.tablets.map((t) => {
    const group = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STONE_SLATE,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    const plinthMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STONE_MID,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    const runeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO1_CORE,
      emissive: PALETTE.HERO1_ACCENT,
      emissiveIntensity: 1.85,
      roughness: 0.2,
      flatShading: true,
    });

    const base = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.22, 0.52, 2, 0.06), plinthMat);
    base.position.y = 0.11;
    base.castShadow = true;
    base.receiveShadow = true;

    const slab = new THREE.Mesh(new RoundedBoxGeometry(0.95, 1.3, 0.28, 2, 0.06), stoneMat);
    slab.position.y = 0.82;
    slab.castShadow = true;
    slab.receiveShadow = true;

    const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), runeMat);
    rune.position.set(0, 1.0, 0.16);
    const halo = createAdditiveHalo(PALETTE.HERO1_CORE, 0.32, 0.25);
    halo.position.copy(rune.position);

    // Floating world-space [E] interaction diamond above tablet
    const promptBadge = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 0),
      new THREE.MeshStandardMaterial({
        color: PALETTE.HERO2_CORE,
        emissive: PALETTE.HERO2_ACCENT,
        emissiveIntensity: 1.7,
        flatShading: true,
      })
    );
    promptBadge.position.set(0, 2.05, 0);
    promptBadge.visible = false;

    group.add(base, slab, rune, halo, promptBadge);
    group.position.set(t.x, t.y, t.z);
    parent.add(group);
    return { ...t, mesh: group, promptBadge };
  });

  // 8. Aether Exit Portal on the Upper Terrace
  const portalPos = { x: -4, y: 1.1, z: -13.6 };
  const portalGroup = new THREE.Group();
  const portalBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.3, 0.22, 12),
    new THREE.MeshStandardMaterial({ color: PALETTE.STONE_SLATE, roughness: 0.78 })
  );
  portalBase.position.y = 0.11;
  portalBase.receiveShadow = true;
  const ringMat = new THREE.MeshStandardMaterial({
    color: PALETTE.STONE_MID,
    emissive: PALETTE.HERO1_ACCENT,
    emissiveIntensity: 0.25,
    roughness: 0.35,
  });
  const portalRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 10, 24), ringMat);
  portalRing.position.y = 1.25;
  const coreMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.38, 0),
    new THREE.MeshStandardMaterial({
      color: PALETTE.HERO1_CORE,
      emissive: PALETTE.HERO1_ACCENT,
      emissiveIntensity: 1.6,
      flatShading: true,
    })
  );
  coreMesh.position.y = 1.25;
  coreMesh.visible = false;
  portalGroup.add(portalBase, portalRing, coreMesh);
  portalGroup.position.set(portalPos.x, portalPos.y, portalPos.z);
  parent.add(portalGroup);

  const exitPortal: ExitPortalRuntime = {
    x: portalPos.x,
    y: portalPos.y,
    z: portalPos.z,
    unlocked: false,
    group: portalGroup,
    ringMat,
    coreMesh,
  };

  return {
    platforms,
    platformMeshes,
    enemies,
    wildlife,
    collectibles,
    tablets,
    crystals,
    clouds,
    exitPortal,
    windUniform,
    sporesGeo,
  };
}

function buildProp(prop: PropDef, crystals: THREE.Mesh[]): THREE.Group {
  const group = new THREE.Group();
  const s = prop.scale ?? 1;

  const stoneMat = new THREE.MeshStandardMaterial({
    color: prop.color ?? PALETTE.STONE_SUNLIT,
    roughness: 0.78,
    metalness: 0.05,
    flatShading: false,
  });
  const midStoneMat = new THREE.MeshStandardMaterial({
    color: PALETTE.STONE_MID,
    roughness: 0.78,
    metalness: 0.05,
    flatShading: false,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    color: PALETTE.TERRACOTTA,
    roughness: 0.78,
    metalness: 0.05,
    flatShading: false,
  });

  if (prop.type === 'pillar') {
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.28, 1.05, 2, 0.06), midStoneMat);
    plinth.position.y = 0.14;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 2.2, 10), stoneMat);
    col.position.y = 1.38;
    const cap = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.26, 1.0, 2, 0.06), terracottaMat);
    cap.position.y = 2.58;
    plinth.castShadow = plinth.receiveShadow = true;
    col.castShadow = col.receiveShadow = true;
    cap.castShadow = cap.receiveShadow = true;
    group.add(plinth, col, cap);
  } else if (prop.type === 'arch') {
    const baseL = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.28, 0.85, 2, 0.06), midStoneMat);
    baseL.position.set(-1.3, 0.14, 0);
    const baseR = new THREE.Mesh(new RoundedBoxGeometry(0.85, 0.28, 0.85, 2, 0.06), midStoneMat);
    baseR.position.set(1.3, 0.14, 0);

    const left = new THREE.Mesh(new RoundedBoxGeometry(0.56, 2.5, 0.56, 2, 0.06), stoneMat);
    left.position.set(-1.3, 1.48, 0);
    const right = new THREE.Mesh(new RoundedBoxGeometry(0.56, 2.5, 0.56, 2, 0.06), stoneMat);
    right.position.set(1.3, 1.48, 0);

    const lintel = new THREE.Mesh(new RoundedBoxGeometry(3.45, 0.5, 0.72, 2, 0.06), stoneMat);
    lintel.position.set(0, 2.9, 0);
    const keystone = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.62, 0.82, 2, 0.06), terracottaMat);
    keystone.position.set(0, 2.94, 0);

    for (const m of [baseL, baseR, left, right, lintel, keystone]) {
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  } else if (prop.type === 'tree') {
    const trunkMat = new THREE.MeshStandardMaterial({
      color: PALETTE.WOOD_WARM,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    const leafBaseMat = new THREE.MeshStandardMaterial({
      color: PALETTE.GRASS_BASE,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });
    const leafTipMat = new THREE.MeshStandardMaterial({
      color: PALETTE.GRASS_TIPS,
      roughness: 0.78,
      metalness: 0.05,
      flatShading: false,
    });

    const rootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 0.35, 8), trunkMat);
    rootCollar.position.y = 0.17;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.35, 8), trunkMat);
    trunk.position.y = 0.85;
    const crown1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), leafBaseMat);
    crown1.position.y = 1.95;
    const crown2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.66, 1), leafTipMat);
    crown2.position.set(0.45, 1.65, 0.25);
    const crown3 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), leafTipMat);
    crown3.position.set(-0.38, 2.35, -0.2);

    for (const m of [rootCollar, trunk, crown1, crown2, crown3]) {
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  } else if (prop.type === 'ruinWall') {
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.32, 0.62, 2, 0.06), midStoneMat);
    base.position.y = 0.16;
    const wall = new THREE.Mesh(new RoundedBoxGeometry(2.7, 1.25, 0.44, 2, 0.06), stoneMat);
    wall.position.y = 0.9;
    const cap = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.22, 0.52, 2, 0.06), terracottaMat);
    cap.position.set(-0.4, 1.62, 0);
    for (const m of [base, wall, cap]) {
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  } else if (prop.type === 'stasisPod') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.3, 12), midStoneMat);
    base.position.y = 0.15;
    const glassMat = new THREE.MeshStandardMaterial({
      color: PALETTE.AETHER_WATER,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.6,
      flatShading: false,
    });
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.55, 12), glassMat);
    pod.position.y = 1.05;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.24, 12), terracottaMat);
    cap.position.y = 1.92;
    const ringMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO1_CORE,
      emissive: PALETTE.HERO1_ACCENT,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 8, 18), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.35;

    base.castShadow = base.receiveShadow = true;
    pod.castShadow = true;
    cap.castShadow = true;
    group.add(base, pod, cap, ring);
  } else if (prop.type === 'crystal') {
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.26, 1.1, 2, 0.06), midStoneMat);
    plinth.position.y = 0.13;
    plinth.castShadow = plinth.receiveShadow = true;

    const crysMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO1_CORE,
      emissive: PALETTE.HERO1_ACCENT,
      emissiveIntensity: 1.9,
      roughness: 0.2,
      metalness: 0.05,
      flatShading: true,
    });
    const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), crysMat);
    crys.position.y = 1.05;
    const halo = createAdditiveHalo(PALETTE.HERO1_CORE, 0.85, 0.25);
    halo.position.copy(crys.position);
    group.add(plinth, crys, halo);
    crystals.push(crys);
  }

  group.position.set(prop.x, prop.y, prop.z);
  group.scale.setScalar(s);
  if (prop.rotationY) group.rotation.y = prop.rotationY;
  return group;
}
