import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../engine/Palette';
import { createMonitorTexture, type ActController } from './shared';

export function createAct1Antarctica(
  earthTex: THREE.Texture,
  cloudTex: THREE.Texture
): ActController {
  const group = new THREE.Group();
  const spaceBg = new THREE.Color(0x07111c);
  const cavernBg = new THREE.Color(0x102232);
  const spaceFog = new THREE.FogExp2(0x07111c, 0.006);
  const cavernFog = new THREE.FogExp2(0x102232, 0.028);

  // 1A: Planet Earth Zoom to Antarctica
  const earthZoomGroup = new THREE.Group();
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 36, 24),
    new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.65, metalness: 0.05 })
  );
  const globeClouds = new THREE.Mesh(
    new THREE.SphereGeometry(4.32, 32, 20),
    new THREE.MeshStandardMaterial({ map: cloudTex, transparent: true, depthWrite: false })
  );
  const atmoHalo = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 32, 20),
    new THREE.MeshBasicMaterial({
      color: PALETTE.RIM_LIGHT,
      transparent: true,
      opacity: 0.16,
      side: THREE.BackSide,
    })
  );
  const antarcticaBeacon = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.55, 24),
    new THREE.MeshBasicMaterial({ color: PALETTE.HERO1_CORE, side: THREE.DoubleSide })
  );
  antarcticaBeacon.position.set(0, -4.24, 0.2);
  antarcticaBeacon.rotation.x = Math.PI / 2;
  earthZoomGroup.add(globe, globeClouds, atmoHalo, antarcticaBeacon);
  group.add(earthZoomGroup);

  // 1B: Enclosed Antarctic Prime Data Sanctuary
  const sanctuaryGroup = new THREE.Group();
  sanctuaryGroup.visible = false;

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0x9ecae1,
    roughness: 0.35,
    metalness: 0.1,
    flatShading: true,
  });
  const iceFloor = new THREE.Mesh(new RoundedBoxGeometry(20, 1.0, 18, 2, 0.06), iceMat);
  iceFloor.position.y = -0.5;
  iceFloor.receiveShadow = true;
  sanctuaryGroup.add(iceFloor);

  const backWall = new THREE.Mesh(new RoundedBoxGeometry(20, 9.5, 1.4, 2, 0.08), iceMat);
  backWall.position.set(0, 4.2, -5.8);
  const leftWall = new THREE.Mesh(new RoundedBoxGeometry(1.4, 9.5, 18, 2, 0.08), iceMat);
  leftWall.position.set(-7.5, 4.2, 0);
  const rightWall = new THREE.Mesh(new RoundedBoxGeometry(1.4, 9.5, 18, 2, 0.08), iceMat);
  rightWall.position.set(7.5, 4.2, 0);
  const ceiling = new THREE.Mesh(new RoundedBoxGeometry(20, 1.2, 18, 2, 0.06), iceMat);
  ceiling.position.set(0, 8.6, 0);
  sanctuaryGroup.add(backWall, leftWall, rightWall, ceiling);

  const glacierMat = new THREE.MeshStandardMaterial({
    color: PALETTE.AETHER_WATER,
    roughness: 0.2,
    metalness: 0.1,
    flatShading: true,
  });
  for (const [gx, gz, gh] of [
    [-5.6, -4.2, 5.2],
    [5.6, -4.2, 5.5],
    [-5.8, 0.8, 4.6],
    [5.8, 0.8, 4.8],
  ]) {
    const pillar = new THREE.Mesh(new THREE.ConeGeometry(0.9, gh, 6), glacierMat);
    pillar.position.set(gx, gh * 0.45, gz);
    sanctuaryGroup.add(pillar);
  }

  const rackMat = new THREE.MeshStandardMaterial({
    color: PALETTE.STONE_SLATE,
    roughness: 0.5,
    metalness: 0.25,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: PALETTE.HERO1_CORE,
    emissive: PALETTE.HERO1_ACCENT,
    emissiveIntensity: 1.5,
  });
  for (const rx of [-3.4, -2.1, 2.1, 3.4]) {
    const rack = new THREE.Mesh(new RoundedBoxGeometry(0.9, 3.0, 0.9, 2, 0.06), rackMat);
    rack.position.set(rx, 1.5, -2.4);
    rack.castShadow = true;
    const strip = new THREE.Mesh(new RoundedBoxGeometry(0.12, 2.2, 0.95, 2, 0.03), ledMat);
    strip.position.set(rx, 1.5, -2.4);
    sanctuaryGroup.add(rack, strip);
  }

  const aiCoreMat = new THREE.MeshStandardMaterial({
    color: PALETTE.RIM_LIGHT,
    emissive: PALETTE.HERO1_ACCENT,
    emissiveIntensity: 1.0,
    roughness: 0.25,
    flatShading: true,
  });
  const aiCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), aiCoreMat);
  aiCore.position.set(0, 1.85, -1.5);
  sanctuaryGroup.add(aiCore);

  const texStandby = createMonitorTexture(false);
  const texAlive = createMonitorTexture(true);
  const screenMat = new THREE.MeshBasicMaterial({ map: texStandby });
  const monitorFrame = new THREE.Mesh(new RoundedBoxGeometry(4.4, 2.2, 0.22, 2, 0.06), rackMat);
  monitorFrame.position.set(0, 3.7, -2.6);
  const monitorDisplay = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 1.9), screenMat);
  monitorDisplay.position.set(0, 3.7, -2.47);
  sanctuaryGroup.add(monitorFrame, monitorDisplay);

  const plantGroup = new THREE.Group();
  plantGroup.position.set(-2.6, 0, 1.6);
  const stemMat = new THREE.MeshStandardMaterial({
    color: PALETTE.GRASS_BASE,
    emissive: PALETTE.HERO1_ACCENT,
    emissiveIntensity: 0.5,
    roughness: 0.7,
  });
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.4, 8), stemMat);
  stem.position.y = 0.7;
  const leaf1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 1), stemMat);
  leaf1.position.set(-0.3, 1.15, 0.1);
  const leaf2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 1), stemMat);
  leaf2.position.set(0.32, 1.25, -0.1);
  plantGroup.add(stem, leaf1, leaf2);
  sanctuaryGroup.add(plantGroup);

  const vine1Geo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.6, 0.55, 1.6),
      new THREE.Vector3(-1.4, 0.25, 0.5),
      new THREE.Vector3(-0.6, 1.05, -0.6),
      new THREE.Vector3(0, 1.75, -1.45),
    ]),
    28,
    0.08,
    7,
    false
  );
  const vine1Total = vine1Geo.index ? vine1Geo.index.count : vine1Geo.attributes.position.count;
  vine1Geo.setDrawRange(0, 0);

  const vine2Geo = new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.4, 0.4, 1.4),
      new THREE.Vector3(-0.4, 0.2, 0.9),
      new THREE.Vector3(0.7, 0.95, -0.4),
      new THREE.Vector3(0.15, 1.7, -1.4),
    ]),
    28,
    0.07,
    7,
    false
  );
  const vine2Total = vine2Geo.index ? vine2Geo.index.count : vine2Geo.attributes.position.count;
  vine2Geo.setDrawRange(0, 0);

  sanctuaryGroup.add(new THREE.Mesh(vine1Geo, stemMat), new THREE.Mesh(vine2Geo, stemMat));
  group.add(sanctuaryGroup);

  return {
    group,
    update(actT, totalT, dt, camera, scene, stars, skyDome) {
      const inSanctuary = actT >= 3.0;
      stars.visible = !inSanctuary;
      skyDome.visible = false;
      earthZoomGroup.visible = !inSanctuary;
      sanctuaryGroup.visible = inSanctuary;

      if (!inSanctuary) {
        scene.background = spaceBg;
        scene.fog = spaceFog;
        const p = Math.min(1, actT / 3.0);
        const ease = p * p * (3 - 2 * p);
        globe.rotation.y = totalT * 0.35;
        globeClouds.rotation.y = totalT * 0.42;
        camera.position.set(0, -1.5 - ease * 3.8, 14.5 - ease * 8.8);
        camera.lookAt(0, -ease * 3.6, 0);
      } else {
        scene.background = cavernBg;
        scene.fog = cavernFog;
        const sTime = actT - 3.0;
        const grow = Math.min(1, sTime / 1.5);
        plantGroup.scale.setScalar(0.15 + grow * 0.85);

        const v1Progress = Math.min(1, Math.max(0, (sTime - 0.6) / 1.5));
        const v2Progress = Math.min(1, Math.max(0, (sTime - 0.9) / 1.5));
        vine1Geo.setDrawRange(0, Math.floor(v1Progress * vine1Total));
        vine2Geo.setDrawRange(0, Math.floor(v2Progress * vine2Total));

        const connected = sTime > 2.2;
        screenMat.map = connected ? texAlive : texStandby;
        screenMat.needsUpdate = true;
        aiCoreMat.emissiveIntensity = connected ? 1.85 : 0.8;
        aiCore.rotation.y += dt * 0.9;

        camera.position.set(Math.sin(sTime * 0.25) * 1.4, 3.1, 7.6);
        camera.lookAt(0, 2.0, -1.5);
      }
    },
    dispose() {
      texStandby.dispose();
      texAlive.dispose();
    },
  };
}
