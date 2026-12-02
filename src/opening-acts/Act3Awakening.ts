import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../engine/Palette';
import { buildArticulatedHuman } from '../entities/HumanRig';
import type { ActController } from './shared';

export function createAct3Awakening(
  earthTex: THREE.Texture,
  cloudTex: THREE.Texture
): ActController {
  const group = new THREE.Group();
  const sunlitBg = new THREE.Color(PALETTE.FOG_GOLDEN);
  const sunlitFog = new THREE.FogExp2(PALETTE.FOG_GOLDEN, 0.012);

  // Earth & clouds softly visible far below the floating ruin
  const earthBelow = new THREE.Mesh(
    new THREE.SphereGeometry(28, 44, 30),
    new THREE.MeshStandardMaterial({ map: earthTex, roughness: 0.72 })
  );
  earthBelow.position.set(0, -32.0, -12);
  const belowClouds = new THREE.Mesh(
    new THREE.SphereGeometry(28.6, 36, 24),
    new THREE.MeshStandardMaterial({ map: cloudTex, transparent: true, depthWrite: false })
  );
  belowClouds.position.copy(earthBelow.position);
  group.add(earthBelow, belowClouds);

  const heroIsland = new THREE.Group();
  const islandStone = new THREE.Mesh(
    new RoundedBoxGeometry(6.2, 1.3, 6.2, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: PALETTE.STONE_SUNLIT, roughness: 0.78 })
  );
  islandStone.position.y = -0.65;
  islandStone.receiveShadow = true;

  const islandMoss = new THREE.Mesh(
    new RoundedBoxGeometry(6.35, 0.18, 6.35, 2, 0.06),
    new THREE.MeshStandardMaterial({ color: PALETTE.GRASS_BASE, roughness: 0.78 })
  );
  islandMoss.position.y = -0.04;
  heroIsland.add(islandStone, islandMoss);

  // Ruined limestone arch
  const archMat = new THREE.MeshStandardMaterial({ color: PALETTE.STONE_MID, roughness: 0.78 });
  const aL = new THREE.Mesh(new RoundedBoxGeometry(0.45, 2.0, 0.45, 2, 0.06), archMat);
  aL.position.set(-1.9, 1.0, -1.8);
  const aR = new THREE.Mesh(new RoundedBoxGeometry(0.45, 2.0, 0.45, 2, 0.06), archMat);
  aR.position.set(-0.3, 1.0, -1.8);
  const aTop = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.4, 0.55, 2, 0.06), archMat);
  aTop.position.set(-1.1, 2.1, -1.8);
  aL.castShadow = aR.castShadow = aTop.castShadow = true;
  heroIsland.add(aL, aR, aTop);

  // Sleeping Stasis Pod in background
  const glassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.AETHER_WATER,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.55,
  });
  const bgPod = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.5, 12), glassMat);
  bgPod.position.set(1.7, 0.75, -1.6);
  heroIsland.add(bgPod);

  // Awake Articulated Hero with glowing Resonance Aura
  const awakeHero = buildArticulatedHuman({
    cloakColor: PALETTE.HERO1_ACCENT,
    tunicColor: PALETTE.STONE_SUNLIT,
    withCloak: true,
  });
  awakeHero.root.position.set(0.2, 0, 0.4);
  heroIsland.add(awakeHero.root);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.8, 32),
    new THREE.MeshBasicMaterial({
      color: PALETTE.HERO1_CORE,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.set(0.2, 0.06, 0.4);
  heroIsland.add(auraRing);

  const awakeOrb = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshStandardMaterial({
      color: PALETTE.HERO1_CORE,
      emissive: PALETTE.HERO1_CORE,
      emissiveIntensity: 1.9,
      flatShading: true,
    })
  );
  awakeOrb.position.set(0.2, 1.45, 0.05);
  heroIsland.add(awakeOrb);

  group.add(heroIsland);

  return {
    group,
    update(actT, totalT, dt, camera, scene, stars, skyDome) {
      stars.visible = false;
      skyDome.visible = true;
      scene.background = sunlitBg;
      scene.fog = sunlitFog;

      earthBelow.rotation.y = totalT * 0.035;
      belowClouds.rotation.y = totalT * 0.05;
      heroIsland.position.y = Math.sin(totalT * 1.1) * 0.12;
      awakeHero.headGroup.rotation.y = Math.sin(totalT * 0.8) * 0.25;
      auraRing.scale.setScalar(1 + Math.sin(totalT * 3) * 0.12);
      awakeOrb.rotation.y += dt * 1.4;

      camera.position.set(4.5 + Math.sin(actT * 0.2) * 1.1, 3.6, 7.2);
      camera.lookAt(0.2, 0.9, 0.2);
    },
    dispose() {
      // No bespoke textures allocated in Act 3
    },
  };
}
