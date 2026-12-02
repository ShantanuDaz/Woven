import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../engine/Palette';
import { createSkyDome } from '../engine/SceneManager';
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
  // Isolated scene for 3 independent split-screen Earth camera feeds
  const feedScene = new THREE.Scene();
  feedScene.background = new THREE.Color(PALETTE.FOG_MIST);
  feedScene.fog = new THREE.FogExp2(PALETTE.FOG_MIST, 0.011);
  feedScene.add(createSkyDome());

  feedScene.add(new THREE.HemisphereLight(PALETTE.HEMI_SKY, PALETTE.HEMI_GROUND, 0.85));
  const sun = new THREE.DirectionalLight(PALETTE.SUN_LIGHT, 2.1);
  sun.position.set(20, 26, 14);
  feedScene.add(sun);
  const rim = new THREE.DirectionalLight(PALETTE.RIM_LIGHT, 0.65);
  rim.position.set(-16, 12, -16);
  feedScene.add(rim);

  const group = new THREE.Group(); // Unused placeholder for parent scene

  // Materials
  const groundMat = new THREE.MeshStandardMaterial({ color: PALETTE.GRASS_SHADED, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_SUNLIT, roughness: 0.78 });
  const midStoneMat = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_MID, roughness: 0.78 });
  const slateMat = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_SLATE, roughness: 0.82 });
  const terraMat = new THREE.MeshStandardMaterial({ color: PALETTE.TERRACOTTA, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: PALETTE.WOOD_WARM, roughness: 0.78 });
  const mossMat = new THREE.MeshStandardMaterial({ color: PALETTE.GRASS_BASE, roughness: 0.78 });
  const leafMat = new THREE.MeshStandardMaterial({ color: PALETTE.GRASS_TIPS, roughness: 0.78 });
  const waterMat = new THREE.MeshStandardMaterial({
    color: PALETTE.AETHER_WATER,
    roughness: 0.15,
    metalness: 0.1,
  });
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
  const pulseMat = new THREE.MeshBasicMaterial({
    color: PALETTE.HERO1_CORE,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });

  const citizens: CitizenRuntime[] = [];
  const bloomTrees: THREE.Mesh[] = [];
  const floatingSlabs: FloatingSlabRuntime[] = [];
  const auroraWaves: THREE.Mesh[] = [];

  const addCitizen = (parentX: number, lx: number, lz: number, dir: number, phase: number) => {
    const wx = parentX + lx;
    const human = buildArticulatedHuman({
      cloakColor: PALETTE.HERO2_ACCENT,
      tunicColor: PALETTE.STONE_SUNLIT,
      withCloak: false,
    });
    human.root.position.set(wx, 0.2, lz);
    human.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    feedScene.add(human.root);

    const podGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 1.65, 12), glassMat);
    podGlass.position.set(wx, 0.22, lz);
    podGlass.scale.y = 0.01;
    podGlass.visible = false;
    feedScene.add(podGlass);

    const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.04, 8, 16), podRingMat);
    podRing.rotation.x = Math.PI / 2;
    podRing.position.set(wx, 0.26, lz);
    podRing.visible = false;
    feedScene.add(podRing);

    citizens.push({ human, podGlass, podRing, baseX: wx, baseZ: lz, walkDir: dir, phase });
  };

  const addZoneBase = (ox: number, floorColor: number) => {
    const floor = new THREE.Mesh(
      new RoundedBoxGeometry(42, 1.2, 42, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.85 })
    );
    floor.position.set(ox, -0.65, -2);
    feedScene.add(floor);

    // Distant mountain silhouettes
    for (const [mx, mz, mr, mh] of [
      [-12, -16, 5.5, 8],
      [0, -18, 7.0, 10],
      [13, -15, 6.0, 8.5],
    ]) {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 6), slateMat);
      mtn.position.set(ox + mx, mh * 0.4 - 0.5, mz);
      feedScene.add(mtn);
    }

    const wave = new THREE.Mesh(new THREE.PlaneGeometry(30, 9), pulseMat);
    wave.position.set(ox, 3.2, -12);
    feedScene.add(wave);
    auroraWaves.push(wave);
  };

  const addFloatingSlab = (ox: number, lx: number, lz: number, lift: number, idx: number) => {
    const sg = new THREE.Group();
    const slab = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.85, 2.8, 2, 0.06), stoneMat);
    const moss = new THREE.Mesh(new RoundedBoxGeometry(2.92, 0.16, 2.92, 2, 0.06), mossMat);
    moss.position.y = 0.42;
    const rootSpike = new THREE.Mesh(new THREE.ConeGeometry(0.85, 1.3, 5), rootMat);
    rootSpike.rotation.x = Math.PI;
    rootSpike.position.y = -0.95;
    sg.add(slab, moss, rootSpike);
    sg.position.set(ox + lx, 0.35, lz);
    feedScene.add(sg);
    floatingSlabs.push({ group: sg, baseY: 0.35, targetLift: lift, phase: idx * 1.3 });
  };

  const addBloomTree = (ox: number, lx: number, lz: number) => {
    const tree = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), leafMat);
    tree.position.set(ox + lx, 0.85, lz);
    tree.scale.setScalar(0.01);
    feedScene.add(tree);
    bloomTrees.push(tree);
  };

  // === FEED 1 (ox = -120): EUROPE — CITY SQUARE ===
  const ox1 = -120;
  addZoneBase(ox1, PALETTE.GRASS_SHADED);
  const plaza1 = new THREE.Mesh(new RoundedBoxGeometry(9.5, 0.35, 9.5, 2, 0.06), stoneMat);
  plaza1.position.set(ox1, 0.05, 0);
  feedScene.add(plaza1);
  for (const [bx, bz, bh] of [
    [-2.8, -2.6, 2.8],
    [2.6, -2.8, 3.2],
    [-3.2, 1.8, 2.1],
  ]) {
    const bldg = new THREE.Mesh(new RoundedBoxGeometry(1.9, bh, 1.9, 2, 0.06), midStoneMat);
    bldg.position.set(ox1 + bx, bh * 0.5 + 0.2, bz);
    const roof = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.32, 2.1, 2, 0.06), terraMat);
    roof.position.set(ox1 + bx, bh + 0.32, bz);
    feedScene.add(bldg, roof);
  }
  for (const [lx, lz] of [
    [-0.8, -1.2],
    [1.6, 1.4],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.35, 6), midStoneMat);
    post.position.set(ox1 + lx, 0.85, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), lampMat);
    bulb.position.set(ox1 + lx, 1.6, lz);
    feedScene.add(post, bulb);
  }
  addCitizen(ox1, -1.4, 1.4, 1, 0);
  addCitizen(ox1, 0.6, 0.2, -1, 1.1);
  addCitizen(ox1, 2.1, 2.1, 1, 2.0);
  addFloatingSlab(ox1, -1.2, -4.4, 2.4, 0);
  addBloomTree(ox1, -2.2, 0.2);
  addBloomTree(ox1, 2.5, -0.6);

  // === FEED 2 (ox = 0): ASIA — PAGODA & AETHER RIVER ===
  const ox2 = 0;
  addZoneBase(ox2, PALETTE.GRASS_BASE);
  const river = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.16, 36, 2, 0.04), waterMat);
  river.position.set(ox2, 0.02, -2);
  const bridge = new THREE.Mesh(new RoundedBoxGeometry(5.2, 0.28, 2.0, 2, 0.06), midStoneMat);
  bridge.position.set(ox2, 0.24, 1.0);
  const pagodaBase = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.45, 3.8, 2, 0.06), stoneMat);
  pagodaBase.position.set(ox2, 0.2, -3.2);
  const pagodaBody = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.8, 1.9, 2, 0.06), woodMat);
  pagodaBody.position.set(ox2, 1.25, -3.2);
  const pRoof1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.65, 4), terraMat);
  pRoof1.rotation.y = Math.PI / 4;
  pRoof1.position.set(ox2, 2.35, -3.2);
  const pRoof2 = new THREE.Mesh(new THREE.ConeGeometry(1.3, 0.55, 4), terraMat);
  pRoof2.rotation.y = Math.PI / 4;
  pRoof2.position.set(ox2, 3.05, -3.2);
  feedScene.add(river, bridge, pagodaBase, pagodaBody, pRoof1, pRoof2);
  addCitizen(ox2, -1.2, 1.0, 1, 0.6);
  addCitizen(ox2, 1.4, 1.2, -1, 1.7);
  addFloatingSlab(ox2, 3.2, -4.6, 2.7, 1);
  addBloomTree(ox2, -3.2, -1.2);
  addBloomTree(ox2, 3.4, -0.8);

  // === FEED 3 (ox = +120): AMERICAS — REDWOOD CANYON ===
  const ox3 = 120;
  addZoneBase(ox3, PALETTE.WOOD_WARM);
  const canyonTerrace = new THREE.Mesh(new RoundedBoxGeometry(9.0, 0.45, 9.0, 2, 0.06), terraMat);
  canyonTerrace.position.set(ox3, 0.1, 0);
  feedScene.add(canyonTerrace);
  for (const [px, pz, s] of [
    [-2.8, -2.4, 1.2],
    [2.6, -2.6, 1.35],
    [3.0, 1.2, 1.0],
  ]) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * s, 0.25 * s, 1.6 * s, 8), woodMat);
    trunk.position.set(ox3 + px, 0.9 * s, pz);
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.0 * s, 1.5 * s, 7), mossMat);
    c1.position.set(ox3 + px, 1.9 * s, pz);
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.72 * s, 1.2 * s, 7), leafMat);
    c2.position.set(ox3 + px, 2.7 * s, pz);
    feedScene.add(trunk, c1, c2);
  }
  addCitizen(ox3, -1.2, 1.3, 1, 0.4);
  addCitizen(ox3, 1.3, 1.6, -1, 2.3);
  addFloatingSlab(ox3, 0, -4.6, 2.6, 2);
  addBloomTree(ox3, -2.5, 0.4);
  addBloomTree(ox3, 1.8, -0.8);

  // 3 Independent Cameras (one per feed)
  const cam1 = new THREE.PerspectiveCamera(38, 1, 0.4, 120);
  const cam2 = new THREE.PerspectiveCamera(38, 1, 0.4, 120);
  const cam3 = new THREE.PerspectiveCamera(38, 1, 0.4, 120);
  const cams = [
    { cam: cam1, ox: ox1 },
    { cam: cam2, ox: ox2 },
    { cam: cam3, ox: ox3 },
  ];

  // Unused ground ref to satisfy unused import lint if needed
  void groundMat;

  return {
    group,
    update(actT, totalT, _dt, _mainCamera, _mainScene, stars, skyDome) {
      stars.visible = false;
      skyDome.visible = false;

      // Subtle earth-shattering camera shake during lift (4.0 - 5.2s)
      const shakeAmp = actT >= 4.0 && actT <= 5.2 ? Math.sin(actT * 45) * 0.14 : 0;

      // Animate each of the 3 cameras smoothly over its own region
      const pull = Math.min(1, Math.max(0, (actT - 3.8) / 2.8));
      const pullEase = pull * pull * (3 - 2 * pull);
      for (let i = 0; i < cams.length; i++) {
        const { cam, ox } = cams[i];
        const pan = Math.sin(actT * 0.35 + i * 1.1) * 1.2;
        cam.position.set(
          ox + pan + shakeAmp,
          4.0 + pullEase * 3.0 + shakeAmp * 0.6,
          8.6 + pullEase * 3.4
        );
        cam.lookAt(ox, 0.8 + pullEase * 0.5, -0.8);
      }

      // Streetlamps dim out when Sleep Pulse hits (2.2s+)
      const powerRatio = Math.max(0.08, 1 - Math.max(0, (actT - 2.2) / 1.0));
      lampMat.emissiveIntensity = 1.7 * powerRatio;

      // Aurora Sleep Waves across all 3 feeds
      if (actT >= 1.8 && actT <= 4.4) {
        const wp = (actT - 1.8) / 2.6;
        for (const w of auroraWaves) {
          w.position.z = -12 + wp * 20;
        }
        pulseMat.opacity = Math.sin(wp * Math.PI) * 0.55;
      } else {
        pulseMat.opacity = 0;
      }

      // Citizens walk -> sleep inside rising Stasis Pods
      const sleepP = Math.min(1, Math.max(0, (actT - 2.2) / 1.8));
      const walking = actT < 2.2;
      for (const c of citizens) {
        if (walking) {
          c.human.root.position.x = c.baseX + Math.sin(actT * 1.6 + c.phase) * 0.65 * c.walkDir;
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
          c.podGlass.position.y = 0.22 + sleepP * 0.82;
        }
      }

      // Terraforming lift & blooming trees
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
    render(renderer, width, height) {
      const panelW = Math.floor(width / 3);
      renderer.setScissorTest(true);

      for (let i = 0; i < 3; i++) {
        const x = i * panelW;
        const w = i === 2 ? width - x : panelW;
        const cam = cams[i].cam;
        cam.aspect = w / Math.max(1, height);
        cam.updateProjectionMatrix();

        renderer.setViewport(x, 0, w, height);
        renderer.setScissor(x, 0, w, height);
        renderer.render(feedScene, cam);
      }

      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, width, height);
      return true;
    },
    dispose() {
      // Scene geometries/materials cleaned up on unmount
    },
  };
}
