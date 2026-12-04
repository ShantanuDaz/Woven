import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createAdditiveHalo } from '../core/Engine';
import { PALETTE } from '../core/Palette';
import type { PlatformRuntime } from '../core/Physics';
import type { LevelDefinition, TabletDef } from '../core/types';
import { GeometryCache } from '../graphics/GeometryCache';
import { MaterialLibrary } from '../graphics/MaterialLibrary';
import { BIRD_PALETTE, Bird } from '../entities/Bird';
import { EnemyBot } from '../entities/EnemyBot';
import { Wildlife } from '../entities/Wildlife';
import { IslandBuilder } from './IslandBuilder';
import { FoliageScatter } from './FoliageScatter';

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

export interface SymmetryPlateRuntime {
  id: string;
  x: number;
  y: number;
  z: number;
  active: boolean;
  ringMat: THREE.MeshStandardMaterial;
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
  birds: Bird[];
  collectibles: CollectibleRuntime[];
  tablets: TabletRuntime[];
  symmetryPlates: SymmetryPlateRuntime[];
  crystals: THREE.Mesh[];
  exitPortal: ExitPortalRuntime;
  tutorialBarrier?: THREE.Group;
  windUniform: { value: number };
  heroPosUniform: { value: THREE.Vector3 };
}

export interface LevelHooks {
  onEnter?: (level: LoadedLevel) => void;
  onUpdate?: (dt: number, elapsed: number, level: LoadedLevel) => void;
  onComplete?: (level: LoadedLevel) => void;
}

export const LevelLoader = {
  load(def: LevelDefinition, parent: THREE.Group): LoadedLevel {
    const platforms: PlatformRuntime[] = [];
    const platformMeshes: THREE.Group[] = [];
    const crystals: THREE.Mesh[] = [];
    const windUniform = { value: 0 };
    const heroPosUniform = { value: new THREE.Vector3() };

    // 1. Grounded Continuous Terrain + Stepped Forest Plateaus
    parent.add(IslandBuilder.buildGroundedTerrain(def));
    for (let i = 0; i < def.platforms.length; i++) {
      const p = def.platforms[i];
      const group = IslandBuilder.buildIsland(p);
      parent.add(group);
      platformMeshes.push(group);

      platforms.push({
        ...p,
        currentY: p.y,
        baseY: p.y,
        phase: i * 1.1,
      });
    }

    // 2. Bridges
    if (def.bridges) {
      for (const b of def.bridges) {
        parent.add(IslandBuilder.buildBridge(b));
      }
    }

    // 3. Instanced Foliage & Wildflowers
    FoliageScatter.scatterGroundCover(def, parent, windUniform, heroPosUniform);

    // 4. Story Props
    for (const prop of def.props) {
      const propGroup = IslandBuilder.buildProp(prop, windUniform);
      parent.add(propGroup);
      if (prop.type === 'crystal' && propGroup.children[0]) {
        crystals.push(propGroup.children[0] as THREE.Mesh);
      }
    }

    // 4b. Distant Atmospheric Scenery (floating ruins & background Sentry Bots)
    if (def.distantScenery) {
      for (const item of def.distantScenery) {
        parent.add(IslandBuilder.buildDistantScenery(item));
      }
    }

    // 5. Symmetry Plates: Carved, beveled stone medallions with recessed glowing inlays
    const symmetryPlates: SymmetryPlateRuntime[] = [];
    if (def.symmetryPlates) {
      const stoneMat = MaterialLibrary.getFlagstoneMaterial();
      const trimMat = MaterialLibrary.getTerracottaMaterial();
      for (const sp of def.symmetryPlates) {
        const plateGroup = new THREE.Group();

        // Beveled octagonal carved stone plinth
        const plinth = new THREE.Mesh(
          new THREE.CylinderGeometry(0.86, 0.98, 0.18, 8),
          stoneMat
        );
        plinth.position.y = 0.09;
        plinth.castShadow = true;
        plinth.receiveShadow = true;

        // Carved terracotta/stone outer collar
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.74, 0.78, 0.04, 8),
          trimMat
        );
        collar.position.y = 0.175;
        collar.receiveShadow = true;

        // Inner carved stone cap
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.64, 0.68, 0.06, 8),
          stoneMat
        );
        cap.position.y = 0.2;
        cap.receiveShadow = true;

        // Recessed glowing rune inlay
        const ringMat = new THREE.MeshStandardMaterial({
          color: PALETTE.ACTIVE_PLATE,
          emissive: PALETTE.ACTIVE_PLATE,
          emissiveIntensity: 1.15,
          roughness: 0.3,
        });
        const inlay = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.56, 8), ringMat);
        inlay.rotation.x = -Math.PI / 2;
        inlay.position.y = 0.232;

        const centerRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), ringMat);
        centerRune.scale.set(1, 0.35, 1);
        centerRune.position.y = 0.238;

        plateGroup.add(plinth, collar, cap, inlay, centerRune);
        plateGroup.position.set(sp.x, sp.y, sp.z);
        parent.add(plateGroup);
        symmetryPlates.push({
          id: sp.id,
          x: sp.x,
          y: sp.y,
          z: sp.z,
          active: false,
          ringMat,
        });
      }
    }

    // 6. Enemies (Sentry Bots)
    const enemies: EnemyBot[] = [];
    for (const e of def.enemies) {
      const bot = new EnemyBot(e.id, e.x, e.y, e.z, e.patrolRadius);
      parent.add(bot.group);
      parent.add(bot.shadow);
      enemies.push(bot);
    }

    // 7. Wildlife
    const wildlife: Wildlife[] = [];
    for (const w of def.wildlife) {
      const animal = new Wildlife(w.id, w.kind === 'boar' ? 'fox' : w.kind, w.x, w.y, w.z);
      parent.add(animal.group);
      parent.add(animal.shadow);
      wildlife.push(animal);
    }

    // 7b. Ambient Soft-Geometric Birds (different colors; some flying, some sitting ~5s ± random ms)
    const birds: Bird[] = [];
    for (let i = 0; i < def.platforms.length; i++) {
      const p = def.platforms[i];
      if (p.width < 6) continue;
      const count = p.width >= 10 ? 3 : 2;
      for (let b = 0; b < count; b++) {
        const bx = p.x + (b - 1) * (p.width * 0.22);
        const bz = p.z + ((i + b) % 2 === 0 ? 1.8 : -1.8);
        const colorHex = BIRD_PALETTE[(i * 3 + b) % BIRD_PALETTE.length];
        const alwaysFly = b === count - 1 && i % 2 === 1;
        const bird = new Bird(bx, p.y, bz, colorHex, alwaysFly, i * 3 + b);
        parent.add(bird.group);
        parent.add(bird.shadow);
        birds.push(bird);
      }
    }

    // 8. Collectibles (Resonance Shards)
    const collectibles: CollectibleRuntime[] = [];
    const shardGeo = new THREE.OctahedronGeometry(0.28, 0);
    const shardMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO2_CORE,
      emissive: PALETTE.HERO2_ACCENT,
      emissiveIntensity: 1.6,
      roughness: 0.2,
      flatShading: true,
    });
    for (const c of def.collectibles) {
      const cg = new THREE.Group();
      const mesh = new THREE.Mesh(shardGeo, shardMat);
      mesh.scale.set(0.85, 1.35, 0.85);
      cg.add(mesh);
      cg.add(createAdditiveHalo(PALETTE.HERO2_CORE, 0.45, 0.32));
      cg.position.set(c.x, c.y, c.z);
      parent.add(cg);
      collectibles.push({
        id: c.id,
        x: c.x,
        y: c.y,
        z: c.z,
        collected: false,
        mesh: cg,
        baseY: c.y,
      });
    }

    // 9. Lore Tablets
    const tablets: TabletRuntime[] = [];
    const stoneMat = MaterialLibrary.getRuinsStoneMaterial();
    const runeMat = MaterialLibrary.getRootGlowMaterial();
    for (const t of def.tablets) {
      const tg = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 0.22), stoneMat);
      slab.position.y = 0.68;
      slab.castShadow = true;
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), runeMat);
      rune.position.set(0, 0.95, 0.14);
      const badge = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), runeMat);
      badge.position.set(0, 2.0, 0);
      badge.visible = false;
      tg.add(slab, rune, badge);
      tg.position.set(t.x, t.y, t.z);
      parent.add(tg);
      tablets.push({ ...t, mesh: tg, promptBadge: badge });
    }

    // 10. Exit Portal
    const lastPlatform = def.platforms[def.platforms.length - 1];
    const px = lastPlatform ? lastPlatform.x : 0;
    const py = lastPlatform ? lastPlatform.y : 0;
    const pz = def.id === '00_awakening_ridge' ? -33.0 : lastPlatform ? lastPlatform.z : -12;

    const portalGroup = new THREE.Group();
    const ringMat = new THREE.MeshStandardMaterial({
      color: PALETTE.STONE_SLATE,
      emissive: PALETTE.RESONANCE_CYAN,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.1, 8, 24), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    const coreMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38, 0),
      MaterialLibrary.getRootGlowMaterial()
    );
    coreMesh.position.y = 1.05;
    coreMesh.visible = false;
    portalGroup.add(ring, coreMesh);
    portalGroup.position.set(px, py, pz);
    parent.add(portalGroup);

    // 11. Level 0 soft vine/stone barrier before the creek bridge (lowers when Task 1 Move completes)
    let tutorialBarrier: THREE.Group | undefined;
    if (def.id === '00_awakening_ridge') {
      tutorialBarrier = new THREE.Group();
      const barrierGeo = GeometryCache.getOrCreate(
        'tutorial:stone-barrier',
        () => new RoundedBoxGeometry(2.6, 0.72, 0.36, 2, 0.1)
      );
      const vineGeo = GeometryCache.getOrCreate(
        'tutorial:vine-accent',
        () => new RoundedBoxGeometry(2.7, 0.22, 0.42, 2, 0.08)
      );
      const stone = new THREE.Mesh(barrierGeo, MaterialLibrary.getRuinsStoneMaterial());
      stone.position.y = 0.36;
      stone.castShadow = stone.receiveShadow = true;
      const vine = new THREE.Mesh(vineGeo, MaterialLibrary.getGrassMaterial(0.5, 1.3));
      vine.position.y = 0.72;
      vine.castShadow = true;
      tutorialBarrier.add(stone, vine);
      tutorialBarrier.position.set(0, 0.9, -4.5);
      parent.add(tutorialBarrier);
    }

    return {
      platforms,
      platformMeshes,
      enemies,
      wildlife,
      birds,
      collectibles,
      tablets,
      symmetryPlates,
      crystals,
      exitPortal: {
        x: px,
        y: py,
        z: pz,
        unlocked: false,
        group: portalGroup,
        ringMat,
        coreMesh,
      },
      tutorialBarrier,
      windUniform,
      heroPosUniform,
    };
  },
};
