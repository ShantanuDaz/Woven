import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../engine/Palette';
import { buildArticulatedHuman, type ArticulatedHumanParts } from '../entities/HumanRig';
import type { ActController } from './shared';

interface CitizenRuntime {
  human: ArticulatedHumanParts;
  podGlass: THREE.Mesh;
  podRing: THREE.Mesh;
  baseX: number;
  baseZ: number;
  walkDir: number;
  phase: number;
}

interface FloatingSlabRuntime {
  group: THREE.Group;
  baseY: number;
  targetLift: number;
  phase: number;
}

export function createAct2Terraforming(): ActController {
  const group = new THREE.Group();
  const earthFog = new THREE.FogExp2(PALETTE.FOG_MIST, 0.011);
  const earthBg = new THREE.Color(PALETTE.FOG_MIST);

  // Continuous Earth Ground & Winding Aether River (ZERO outer space!)
  const groundMat = new THREE.MeshStandardMaterial({
    color: PALETTE.GRASS_SHADED,
    roughness: 0.85,
  });
  const terrainFloor = new THREE.Mesh(new RoundedBoxGeometry(64, 1.2, 44, 2, 0.06), groundMat);
  terrainFloor.position.set(0, -0.65, -4);
  terrainFloor.receiveShadow = true;
  group.add(terrainFloor);

  // Winding Aether River across center valley
  const waterMat = new THREE.MeshStandardMaterial({
    color: PALETTE.AETHER_WATER,
    roughness: 0.15,
    metalness: 0.1,
  });
  const river = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.14, 34, 2, 0.04), waterMat);
  river.position.set(0, -0.02, -3);
  river.receiveShadow = true;
  group.add(river);

  // Distant Misty Mountain Silhouettes framing Earth's horizon
  const mtnMat = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_SLATE, roughness: 0.9 });
  for (const [mx, mz, mr, mh] of [
    [-22, -18, 6.5, 9],
    [-11, -20, 7.5, 11],
    [2, -21, 8.0, 12],
    [14, -19, 7.0, 10],
    [24, -17, 6.0, 8.5],
  ]) {
    const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), mtnMat);
    mtn.position.set(mx, mh * 0.42 - 0.5, mz);
    group.add(mtn);
  }

  // Materials
  const stoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_SUNLIT, roughness: 0.78 });
  const midStoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_MID, roughness: 0.78 });
  const terraMat = new THREE.MeshStandardMaterial({ color: PALETTE.TERRACOTTA, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: PALETTE.WOOD_WARM, roughness: 0.78 });
  const mossMat = new THREE.MeshStandardMaterial({ color: PALETTE.GRASS_BASE, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: PALETTE.GRASS_TIPS, roughness: 0.78 });

  const lampMat = new THREE.MeshStandardMaterial({
    color: PALETTE.HERO2_CORE,
    emissive: PALETTE.HERO2_ACCENT,
    emissiveIntensity: 1.7,
  });
  const rootMat = new THREE.MeshStandardMaterial({
    color: PALETTE.HERO1_ACCENT,
    emissive: PALETTE.HERO1_ACCENT,
    emissiveIntensity: 1.4,
    flatShading: true,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.AETHER_WATER,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
  });
  const podRingMat = new THREE.MeshStandardMaterial({
    color: PALETTE.HERO2_CORE,
    emissive: PALETTE.HERO2_ACCENT,
    emissiveIntensity: 1.5,
  });

  // === REGION 1 (LEFT, x = -6.5): CITY SQUARE (EUROPE) ===
  const cityGroup = new THREE.Group();
  cityGroup.position.set(-6.8, 0, 0);
  const cityPlaza = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.35, 6.8, 2, 0.06), stoneMat);
  cityPlaza.position.y = 0.1;
  cityPlaza.receiveShadow = true;
  cityGroup.add(cityPlaza);

  for (const [bx, bz, bh] of [
    [-2.1, -2.0, 2.4],
    [1.8, -2.2, 2.9],
  ]) {
    const bldg = new THREE.Mesh(new RoundedBoxGeometry(1.7, bh, 1.7, 2, 0.06), midStoneMat);
    bldg.position.set(bx, bh * 0.5 + 0.25, bz);
    bldg.castShadow = true;
    const roof = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.3, 1.9, 2, 0.06), terraMat);
    roof.position.set(bx, bh + 0.35, bz);
    roof.castShadow = true;
    cityGroup.add(bldg, roof);
  }
  // Streetlamps (dim when power is rerouted!)
  for (const [lx, lz] of [
    [-0.5, -1.2],
    [1.9, 1.2],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.3, 6), midStoneMat);
    post.position.set(lx, 0.85, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lampMat);
    bulb.position.set(lx, 1.55, lz);
    cityGroup.add(post, bulb);
  }
  group.add(cityGroup);

  // === REGION 2 (CENTER, x = 0): PAGODA & CURVED BRIDGE (ASIA) ===
  const asiaGroup = new THREE.Group();
  const bridge = new THREE.Mesh(new RoundedBoxGeometry(4.4, 0.28, 1.9, 2, 0.06), midStoneMat);
  bridge.position.set(0, 0.28, 0.6);
  bridge.castShadow = bridge.receiveShadow = true;
  asiaGroup.add(bridge);

  const pagodaBase = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.45, 3.4, 2, 0.06), stoneMat);
  pagodaBase.position.set(0, 0.2, -2.8);
  const pagodaBody = new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.6, 1.8, 2, 0.06), woodMat);
  pagodaBody.position.set(0, 1.2, -2.8);
  pagodaBody.castShadow = true;
  const pagodaRoof1 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 0.65, 4), terraMat);
  pagodaRoof1.rotation.y = Math.PI / 4;
  pagodaRoof1.position.set(0, 2.2, -2.8);
  const pagodaRoof2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.55, 4), terraMat);
  pagodaRoof2.rotation.y = Math.PI / 4;
  pagodaRoof2.position.set(0, 2.85, -2.8);
  asiaGroup.add(pagodaBase, pagodaBody, pagodaRoof1, pagodaRoof2);
  group.add(asiaGroup);

  // === REGION 3 (RIGHT, x = +6.8): FOREST VALLEY & CLIFFS (AMERICAS) ===
  const valleyGroup = new THREE.Group();
  valleyGroup.position.set(6.8, 0, 0);
  const cliff = new THREE.Mesh(new RoundedBoxGeometry(6.6, 0.45, 6.6, 2, 0.06), terraMat);
  cliff.position.y = 0.15;
  cliff.receiveShadow = true;
  const pineTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.6, 8), woodMat);
  pineTrunk.position.set(1.8, 1.1, -1.8);
  const pineCone1 = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.5, 7), mossMat);
  pineCone1.position.set(1.8, 2.1, -1.8);
  const pineCone2 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.2, 7), leafMat);
  pineCone2.position.set(1.8, 2.9, -1.8);
  pineCone1.castShadow = pineCone2.castShadow = true;
  valleyGroup.add(cliff, pineTrunk, pineCone1, pineCone2);
  group.add(valleyGroup);

  // === ARTICULATED CITIZENS (Walk naturally, then recline into rising Stasis Pods) ===
  const citizens: CitizenRuntime[] = [];
  const citizenCoords: Array<[number, number, number, number]> = [
    [-7.8, 1.1, 1, 0],
    [-6.2, 0.4, -1, 1.1],
    [-5.2, 1.6, 1, 2.2],
    [-0.9, 0.65, 1, 0.7],
    [0.9, 0.55, -1, 1.8],
    [5.8, 0.9, 1, 0.4],
    [7.5, 1.3, -1, 2.5],
  ];
  for (const [cx, cz, dir, phase] of citizenCoords) {
    const human = buildArticulatedHuman({
      cloakColor: PALETTE.HERO2_ACCENT,
      tunicColor: PALETTE.STONE_SUNLIT,
      withCloak: false,
    });
    human.root.position.set(cx, 0.28, cz);
    human.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(human.root);

    const podGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.65, 12), glassMat);
    podGlass.position.set(cx, 0.3, cz);
    podGlass.scale.y = 0.01;
    podGlass.visible = false;
    group.add(podGlass);

    const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 8, 16), podRingMat);
    podRing.rotation.x = Math.PI / 2;
    podRing.position.set(cx, 0.34, cz);
    podRing.visible = false;
    group.add(podRing);

    citizens.push({
      human,
      podGlass,
      podRing,
      baseX: cx,
      baseZ: cz,
      walkDir: dir,
      phase,
    });
  }

  // === TERRAFORMING ELEMENTS: BLOOMING TREES + FLOATING RUIN SLABS ===
  const bloomGroup = new THREE.Group();
  const bloomTrees: THREE.Mesh[] = [];
  for (const [tx, tz] of [
    [-8.0, -0.5],
    [-5.0, -1.6],
    [-2.0, -1.6],
    [2.0, -1.6],
    [5.2, -1.8],
    [8.2, 0.2],
  ]) {
    const tree = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), leafMat);
    tree.position.set(tx, 0.85, tz);
    tree.scale.setScalar(0.01);
    tree.castShadow = true;
    bloomGroup.add(tree);
    bloomTrees.push(tree);
  }
  group.add(bloomGroup);

  const floatingSlabs: FloatingSlabRuntime[] = [];
  for (const [sx, sy, sz, lift, idx] of [
    [-7.6, 0.4, -3.6, 2.2, 0],
    [0, 0.5, -5.2, 2.8, 1],
    [7.4, 0.4, -3.6, 2.4, 2],
  ]) {
    const sg = new THREE.Group();
    const slab = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.85, 2.8, 2, 0.06), stoneMat);
    slab.castShadow = slab.receiveShadow = true;
    const moss = new THREE.Mesh(new RoundedBoxGeometry(2.92, 0.16, 2.92, 2, 0.06), mossMat);
    moss.position.y = 0.42;
    const rootSpike = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.3, 5), rootMat);
    rootSpike.rotation.x = Math.PI;
    rootSpike.position.y = -0.95;
    sg.add(slab, moss, rootSpike);
    sg.position.set(sx, sy, sz);
    group.add(sg);
    floatingSlabs.push({ group: sg, baseY: sy, targetLift: lift, phase: idx * 1.4 });
  }

  // Towering Cyan Aurora Sleep Pulse Wave sweeping horizon-to-horizon
  const pulseMat = new THREE.MeshBasicMaterial({
    color: PALETTE.HERO1_CORE,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const auroraWave = new THREE.Mesh(new THREE.PlaneGeometry(42, 10), pulseMat);
  auroraWave.position.set(0, 3.5, -14);
  group.add(auroraWave);

  return {
    group,
    update(actT, totalT, _dt, camera, scene, stars, skyDome) {
      stars.visible = false;
      skyDome.visible = true;
      scene.background = earthBg;
      scene.fog = earthFog;

      // Shot 1 (0-2.2s): Low sweeping pan Left -> Center -> Right
      // Shot 2 (2.2-4.2s): Pulse sweeps, lamps dim, citizens fall asleep
      // Shot 3 (4.2-7.5s): Pull up to wide panoramic diorama as Earth terraforms
      if (actT < 2.4) {
        const p = actT / 2.4;
        camera.position.set(-5.5 + p * 8.0, 3.4, 8.2);
        camera.lookAt(-4.5 + p * 7.5, 0.9, -0.5);
      } else if (actT < 4.4) {
        const p = (actT - 2.4) / 2.0;
        camera.position.set(2.5 - p * 2.5, 3.4 + p * 1.6, 8.2 + p * 3.2);
        camera.lookAt(3.0 - p * 3.0, 0.9, -0.8);
      } else {
        const p = Math.min(1, (actT - 4.4) / 3.0);
        const ease = p * p * (3 - 2 * p);
        camera.position.set(Math.sin(actT * 0.14) * 1.5, 5.0 + ease * 3.8, 11.4 + ease * 4.2);
        camera.lookAt(0, 0.8 + ease * 0.4, -1.2);
      }

      // Power shutoff on city streetlamps when wave hits (2.2s+)
      const powerRatio = Math.max(0.08, 1 - Math.max(0, (actT - 2.2) / 1.0));
      lampMat.emissiveIntensity = 1.7 * powerRatio;

      // Aurora Sleep Wave sweep (2.0s -> 4.2s)
      if (actT >= 1.8 && actT <= 4.4) {
        const wp = (actT - 1.8) / 2.6;
        auroraWave.position.z = -14 + wp * 24;
        pulseMat.opacity = Math.sin(wp * Math.PI) * 0.55;
      } else {
        pulseMat.opacity = 0;
      }

      // Citizens walk (0-2.2s), then recline into rising Stasis Pods (2.2-4.2s)
      const sleepP = Math.min(1, Math.max(0, (actT - 2.2) / 1.8));
      const walking = actT < 2.2;
      for (const c of citizens) {
        if (walking) {
          const walkOffset = Math.sin(actT * 1.6 + c.phase) * 0.65 * c.walkDir;
          c.human.root.position.x = c.baseX + walkOffset;
          const swing = Math.sin(actT * 7 + c.phase) * 0.55;
          c.human.legL.rotation.x = swing;
          c.human.legR.rotation.x = -swing;
          c.human.armL.rotation.x = -swing * 0.6;
          c.human.armR.rotation.x = swing * 0.6;
          c.human.headGroup.rotation.x = 0;
          c.human.torsoGroup.rotation.x = 0;
          c.podGlass.visible = false;
          c.podRing.visible = false;
        } else {
          c.human.legL.rotation.x *= 0.88;
          c.human.legR.rotation.x *= 0.88;
          c.human.armL.rotation.x *= 0.88;
          c.human.armR.rotation.x *= 0.88;
          c.human.headGroup.rotation.x = sleepP * 0.42;
          c.human.torsoGroup.rotation.x = sleepP * 0.14;

          c.podGlass.visible = true;
          c.podRing.visible = true;
          c.podGlass.position.x = c.human.root.position.x;
          c.podRing.position.x = c.human.root.position.x;
          c.podGlass.scale.y = 0.04 + sleepP * 0.96;
          c.podGlass.position.y = 0.3 + sleepP * 0.82;
        }
      }

      // Terraforming (4.0s+): Bloom trees & lift floating ruin slabs
      const terraP = Math.min(1, Math.max(0, (actT - 4.0) / 2.8));
      const terraEase = terraP * terraP * (3 - 2 * terraP);
      for (const tree of bloomTrees) {
        tree.scale.setScalar(0.02 + terraEase * 0.98);
      }
      for (const fs of floatingSlabs) {
        fs.group.position.y =
          fs.baseY + terraEase * fs.targetLift + Math.sin(totalT * 1.3 + fs.phase) * 0.14 * terraEase;
      }
    },
    dispose() {
      // Shared textures handled by OpeningCinematicPage
    },
  };
}
