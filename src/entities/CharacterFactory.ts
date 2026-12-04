import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COOP_CLOAK_ACCENTS, PALETTE } from '../core/Palette';
import type { HeadStyle, HeroConfig, OutfitType, WeaponConduit } from '../core/types';
import { GeometryCache } from '../graphics/GeometryCache';

export interface HeroRig {
  root: THREE.Group;
  shadowDisc: THREE.Mesh;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  scarfRoot: THREE.Group;
  scarfSegments: THREE.Mesh[];
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  chestCrystal: THREE.Mesh;
  headPivot: THREE.Group;
  headMesh: THREE.Mesh;
  hairOrHood: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  resonanceMat: THREE.MeshStandardMaterial;
  ponchoMat: THREE.MeshStandardMaterial;
  tunicMat: THREE.MeshStandardMaterial;
  config: HeroConfig;
}

export interface EchoRig {
  root: THREE.Group;
  tailSegments: THREE.Mesh[];
  crystalAnchor: THREE.Object3D;
}

function buildOutfitTorso(
  outfitType: OutfitType,
  ponchoMat: THREE.MeshStandardMaterial,
  tunicMat: THREE.MeshStandardMaterial,
  hemMat: THREE.MeshStandardMaterial
): THREE.Group {
  const torso = new THREE.Group();

  // Cream under-tunic peeking below the poncho
  const underTunicGeo = GeometryCache.getOrCreate(
    'hero:under-tunic',
    () => new THREE.CylinderGeometry(0.17, 0.24, 0.34, 16)
  );
  const underTunic = new THREE.Mesh(underTunicGeo, tunicMat);
  underTunic.position.y = 0.14;
  underTunic.castShadow = true;
  torso.add(underTunic);

  if (outfitType === 'Poncho') {
    // Smooth truncated ConeGeometry poncho (Saffron-Crimson #E85D4A)
    const ponchoGeo = GeometryCache.getOrCreate(
      'hero:poncho-cone',
      () => new THREE.CylinderGeometry(0.18, 0.41, 0.46, 18)
    );
    const poncho = new THREE.Mesh(ponchoGeo, ponchoMat);
    poncho.scale.set(1.04, 1, 0.96);
    poncho.position.y = 0.25;
    poncho.castShadow = true;
    poncho.receiveShadow = true;
    torso.add(poncho);

    // Golden-Ochre hem band (#F59E0B)
    const hemGeo = GeometryCache.getOrCreate(
      'hero:poncho-hem',
      () => new THREE.CylinderGeometry(0.395, 0.425, 0.065, 18)
    );
    const hem = new THREE.Mesh(hemGeo, hemMat);
    hem.scale.set(1.04, 1, 0.96);
    hem.position.y = 0.04;
    torso.add(hem);
  } else if (outfitType === 'Coat') {
    const coatGeo = GeometryCache.getOrCreate(
      'hero:coat',
      () => new RoundedBoxGeometry(0.44, 0.5, 0.34, 2, 0.08)
    );
    const lapelGeo = GeometryCache.getOrCreate(
      'hero:coat-lapel',
      () => new RoundedBoxGeometry(0.18, 0.46, 0.36, 2, 0.05)
    );
    const coat = new THREE.Mesh(coatGeo, ponchoMat);
    coat.position.y = 0.24;
    coat.castShadow = true;
    const lapel = new THREE.Mesh(lapelGeo, hemMat);
    lapel.position.y = 0.24;
    torso.add(coat, lapel);
  } else {
    const vestGeo = GeometryCache.getOrCreate(
      'hero:vest',
      () => new THREE.CylinderGeometry(0.2, 0.25, 0.42, 16)
    );
    const beltGeo = GeometryCache.getOrCreate(
      'hero:vest-belt',
      () => new THREE.CylinderGeometry(0.255, 0.255, 0.075, 16)
    );
    const vest = new THREE.Mesh(vestGeo, ponchoMat);
    vest.position.y = 0.22;
    vest.castShadow = true;
    const belt = new THREE.Mesh(beltGeo, hemMat);
    belt.position.y = 0.08;
    torso.add(vest, belt);
  }

  return torso;
}

function buildExplorerHood(
  headStyle: HeadStyle,
  hoodMat: THREE.MeshStandardMaterial,
  ponchoMat: THREE.MeshStandardMaterial,
  darkMat: THREE.MeshStandardMaterial,
  resonanceMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();

  if (headStyle === 'BotanistHat') {
    const hairMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO_HAIR_BROWN,
      roughness: 0.85,
      metalness: 0.0,
    });
    const brimGeo = GeometryCache.getOrCreate(
      'hero:hat-brim',
      () => new THREE.CylinderGeometry(0.42, 0.44, 0.05, 18)
    );
    const domeGeo = GeometryCache.getOrCreate(
      'hero:hat-dome',
      () => new THREE.CylinderGeometry(0.22, 0.28, 0.2, 16)
    );
    const bandGeo = GeometryCache.getOrCreate(
      'hero:hat-band',
      () => new THREE.CylinderGeometry(0.26, 0.27, 0.05, 16)
    );
    const brim = new THREE.Mesh(brimGeo, hairMat);
    brim.position.y = 0.22;
    brim.castShadow = true;
    const dome = new THREE.Mesh(domeGeo, hairMat);
    dome.position.y = 0.32;
    dome.castShadow = true;
    const ribbon = new THREE.Mesh(bandGeo, ponchoMat);
    ribbon.position.y = 0.25;
    group.add(brim, dome, ribbon);
    return group;
  }

  // Soft RoundedBoxGeometry cream hood (#F5EFE6) framing the inset face
  const hoodGeo = GeometryCache.getOrCreate(
    'hero:hood-box',
    () => new RoundedBoxGeometry(0.52, 0.48, 0.48, 2, 0.13)
  );
  const hoodBox = new THREE.Mesh(hoodGeo, hoodMat);
  hoodBox.position.set(0, 0.02, -0.02);
  hoodBox.castShadow = true;
  hoodBox.receiveShadow = true;
  group.add(hoodBox);

  if (headStyle === 'Goggles') {
    const bandGeo = GeometryCache.getOrCreate(
      'hero:goggles-band',
      () => new RoundedBoxGeometry(0.54, 0.07, 0.5, 2, 0.02)
    );
    const lensGeo = GeometryCache.getOrCreate(
      'hero:goggles-lens',
      () => new THREE.CylinderGeometry(0.06, 0.06, 0.05, 14)
    );
    const band = new THREE.Mesh(bandGeo, darkMat);
    band.position.y = 0.14;
    const lensL = new THREE.Mesh(lensGeo, resonanceMat);
    lensL.rotation.x = Math.PI / 2;
    lensL.position.set(-0.09, 0.14, 0.24);
    const lensR = new THREE.Mesh(lensGeo, resonanceMat);
    lensR.rotation.x = Math.PI / 2;
    lensR.position.set(0.09, 0.14, 0.24);
    group.add(band, lensL, lensR);
  }

  return group;
}

function buildWeaponConduit(
  conduit: WeaponConduit,
  resonanceMat: THREE.MeshStandardMaterial
): THREE.Group {
  const group = new THREE.Group();
  const shaftMat = new THREE.MeshStandardMaterial({
    color: PALETTE.WARM_BRASS,
    roughness: 0.4,
    metalness: 0.55,
  });

  if (conduit === 'Staff') {
    const shaftGeo = GeometryCache.getOrCreate(
      'hero:staff-shaft',
      () => new THREE.CylinderGeometry(0.022, 0.026, 0.82, 10)
    );
    const orbGeo = GeometryCache.getOrCreate(
      'hero:staff-orb',
      () => new THREE.SphereGeometry(0.075, 12, 10)
    );
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    shaft.position.y = 0.14;
    const orb = new THREE.Mesh(orbGeo, resonanceMat);
    orb.position.y = 0.56;
    group.add(shaft, orb);
  } else if (conduit === 'Lantern') {
    const handleGeo = GeometryCache.getOrCreate(
      'hero:lantern-handle',
      () => new THREE.CylinderGeometry(0.02, 0.02, 0.26, 10)
    );
    const cageGeo = GeometryCache.getOrCreate(
      'hero:lantern-cage',
      () => new RoundedBoxGeometry(0.14, 0.16, 0.14, 2, 0.04)
    );
    const handle = new THREE.Mesh(handleGeo, shaftMat);
    handle.position.y = -0.05;
    const cage = new THREE.Mesh(cageGeo, resonanceMat);
    cage.position.y = -0.2;
    group.add(handle, cage);
  } else {
    const prismGeo = GeometryCache.getOrCreate(
      'hero:conduit-box',
      () => new RoundedBoxGeometry(0.12, 0.18, 0.12, 2, 0.04)
    );
    const prism = new THREE.Mesh(prismGeo, resonanceMat);
    prism.position.y = 0.11;
    group.add(prism);
  }
  return group;
}

/**
 * Soft-Geometric Iconic Hero & Echo Spirit per CHARACTER_AND_ENTITIES.md.
 */
export const CharacterFactory = {
  createHero(config: HeroConfig): HeroRig {
    const root = new THREE.Group();
    root.name = 'CharacterRoot';

    // 1. ShadowDisc (y = 0.01, dark slate, opacity 0.32)
    const shadowGeo = GeometryCache.getOrCreate('hero:shadow-disc', () => {
      const g = new THREE.CircleGeometry(0.5, 18);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: PALETTE.DARK_SLATE,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    });
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.position.y = 0.01;
    shadowDisc.name = 'ShadowDisc';
    root.add(shadowDisc);

    const fallbackCloak =
      config.playerIndex !== undefined
        ? COOP_CLOAK_ACCENTS[config.playerIndex % COOP_CLOAK_ACCENTS.length]
        : COOP_CLOAK_ACCENTS[0];
    const cloakHex = config.cloakColor || fallbackCloak;
    const resColor = new THREE.Color(config.resonanceColor || '#2EE6D6');

    const resonanceMat = new THREE.MeshStandardMaterial({
      color: resColor,
      emissive: resColor,
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.05,
    });

    const ponchoMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(cloakHex),
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });

    const tunicMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO_HOOD_CREAM,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });

    const hemMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO_HEM_GOLD,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });

    const bootMat = new THREE.MeshStandardMaterial({
      color: PALETTE.HERO_BOOTS_BROWN,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });

    const darkMat = new THREE.MeshStandardMaterial({
      color: PALETTE.DARK_SLATE,
      roughness: 0.5,
      metalness: 0.0,
    });

    // 2. BodyPivot (leans 10° into velocity, bobs vertically on walk)
    const bodyPivot = new THREE.Group();
    bodyPivot.position.y = 0.42;
    bodyPivot.name = 'BodyPivot';
    root.add(bodyPivot);

    const torso = buildOutfitTorso(config.outfitType, ponchoMat, tunicMat, hemMat);
    torso.name = 'Torso';
    bodyPivot.add(torso);

    // ResonanceLantern (small glowing cyan RoundedBox #2EE6D6; Tether anchor)
    const lanternGeo = GeometryCache.getOrCreate(
      'hero:resonance-lantern',
      () => new RoundedBoxGeometry(0.11, 0.13, 0.09, 2, 0.03)
    );
    const chestCrystal = new THREE.Mesh(lanternGeo, resonanceMat);
    chestCrystal.position.set(0, 0.34, 0.24);
    chestCrystal.name = 'ResonanceLantern';
    bodyPivot.add(chestCrystal);

    // ScarfRoot (3 chained trailing RoundedBox segments)
    const scarfRoot = new THREE.Group();
    scarfRoot.position.set(0, 0.42, -0.15);
    scarfRoot.name = 'ScarfRoot';
    const scarfSegments: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const segGeo = GeometryCache.getOrCreate(
        `hero:scarf-${i}`,
        () => new RoundedBoxGeometry(0.15 - i * 0.02, 0.055, 0.18, 2, 0.025)
      );
      const seg = new THREE.Mesh(segGeo, i === 2 ? hemMat : ponchoMat);
      seg.position.set(0, -i * 0.05, -0.12 - i * 0.15);
      seg.castShadow = true;
      scarfRoot.add(seg);
      scarfSegments.push(seg);
    }
    bodyPivot.add(scarfRoot);

    // LeftArmPivot & RightArmPivot (CapsuleGeometry sleeves)
    const armGeo = GeometryCache.getOrCreate(
      'hero:arm-capsule',
      () => new THREE.CapsuleGeometry(0.055, 0.19, 6, 10)
    );
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.28, 0.35, 0);
    leftArmPivot.name = 'LeftArmPivot';
    const leftArm = new THREE.Mesh(armGeo, ponchoMat);
    leftArm.position.y = -0.1;
    leftArm.castShadow = true;
    leftArmPivot.add(leftArm);
    bodyPivot.add(leftArmPivot);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.28, 0.35, 0);
    rightArmPivot.name = 'RightArmPivot';
    const rightArm = new THREE.Mesh(armGeo, ponchoMat);
    rightArm.position.y = -0.1;
    rightArm.castShadow = true;
    rightArmPivot.add(rightArm);

    const weapon = buildWeaponConduit(config.weaponConduit, resonanceMat);
    weapon.position.set(0, -0.2, 0.08);
    weapon.rotation.x = Math.PI * 0.35;
    rightArmPivot.add(weapon);
    bodyPivot.add(rightArmPivot);

    // HeadPivot (height ≈ 1.45 units)
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.72, 0);
    headPivot.name = 'HeadPivot';
    bodyPivot.add(headPivot);

    // Inset FacePlate (soft RoundedBox #E8B896)
    const faceGeo = GeometryCache.getOrCreate(
      'hero:face-plate',
      () => new RoundedBoxGeometry(0.36, 0.34, 0.18, 2, 0.07)
    );
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xe8b896,
      roughness: 0.85,
      metalness: 0.0,
    });
    const headMesh = new THREE.Mesh(faceGeo, headMat);
    headMesh.position.set(0, 0.01, 0.16);
    headMesh.castShadow = true;
    headMesh.name = 'FacePlate';
    headPivot.add(headMesh);

    const hairOrHood = buildExplorerHood(
      config.headStyle,
      tunicMat,
      ponchoMat,
      darkMat,
      resonanceMat
    );
    hairOrHood.name = 'ExplorerHood';
    headPivot.add(hairOrHood);

    // Crisp dark-slate dot eyes (#1E2430)
    const eyeGeo = GeometryCache.getOrCreate(
      'hero:eye-dot',
      () => new THREE.SphereGeometry(0.032, 10, 8)
    );
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, darkMat);
      eye.scale.set(0.9, 1.15, 0.6);
      eye.position.set(side * 0.082, 0.01, 0.25);
      headPivot.add(eye);
    }

    // LeftLegPivot & RightLegPivot (CapsuleGeometry boots)
    const bootGeo = GeometryCache.getOrCreate(
      'hero:boot-capsule',
      () => new THREE.CapsuleGeometry(0.068, 0.2, 6, 10)
    );
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.11, 0.4, 0);
    leftLegPivot.name = 'LeftLegPivot';
    const leftBoot = new THREE.Mesh(bootGeo, bootMat);
    leftBoot.position.y = -0.19;
    leftBoot.castShadow = true;
    leftLegPivot.add(leftBoot);
    root.add(leftLegPivot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.11, 0.4, 0);
    rightLegPivot.name = 'RightLegPivot';
    const rightBoot = new THREE.Mesh(bootGeo, bootMat);
    rightBoot.position.y = -0.19;
    rightBoot.castShadow = true;
    rightLegPivot.add(rightBoot);
    root.add(rightLegPivot);

    return {
      root,
      shadowDisc,
      bodyPivot,
      torso,
      scarfRoot,
      scarfSegments,
      leftArmPivot,
      rightArmPivot,
      chestCrystal,
      headPivot,
      headMesh,
      hairOrHood,
      leftLegPivot,
      rightLegPivot,
      resonanceMat,
      ponchoMat,
      tunicMat,
      config,
    };
  },

  /**
   * Solo AI Companion (Echo): cute rounded-cuboid + cone-ear fox spirit (#2EE6D6 / #E0FFFC).
   */
  createEcho(): EchoRig {
    const root = new THREE.Group();
    root.name = 'EchoCompanion';

    const coreMat = new THREE.MeshStandardMaterial({
      color: PALETTE.ECHO_CYAN,
      emissive: PALETTE.ECHO_CYAN,
      emissiveIntensity: 0.75,
      roughness: 0.65,
      metalness: 0.0,
    });
    const tailMat = new THREE.MeshStandardMaterial({
      color: PALETTE.ECHO_CORE,
      emissive: PALETTE.ECHO_CYAN,
      emissiveIntensity: 1.4,
      roughness: 0.35,
      metalness: 0.0,
    });
    const eyeMat = new THREE.MeshStandardMaterial({
      color: PALETTE.DARK_SLATE,
      roughness: 0.4,
    });

    const torsoGeo = GeometryCache.getOrCreate(
      'echo:torso',
      () => new RoundedBoxGeometry(0.28, 0.22, 0.42, 2, 0.07)
    );
    const torso = new THREE.Mesh(torsoGeo, coreMat);
    torso.castShadow = true;
    root.add(torso);

    const headGeo = GeometryCache.getOrCreate(
      'echo:head',
      () => new RoundedBoxGeometry(0.28, 0.24, 0.26, 2, 0.07)
    );
    const head = new THREE.Mesh(headGeo, coreMat);
    head.position.set(0, 0.1, 0.22);
    head.castShadow = true;
    root.add(head);

    const eyeGeo = GeometryCache.getOrCreate(
      'echo:eye',
      () => new THREE.SphereGeometry(0.022, 8, 8)
    );
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.065, 0.12, 0.35);
      root.add(eye);
    }

    const earGeo = GeometryCache.getOrCreate(
      'echo:ear-cone',
      () => new THREE.ConeGeometry(0.06, 0.16, 12)
    );
    const earL = new THREE.Mesh(earGeo, coreMat);
    earL.position.set(-0.085, 0.28, 0.2);
    earL.rotation.z = 0.22;
    const earR = new THREE.Mesh(earGeo, coreMat);
    earR.position.set(0.085, 0.28, 0.2);
    earR.rotation.z = -0.22;
    root.add(earL, earR);

    const legGeo = GeometryCache.getOrCreate(
      'echo:leg-capsule',
      () => new THREE.CapsuleGeometry(0.032, 0.09, 4, 8)
    );
    const legOffsets: Array<[number, number]> = [
      [-0.08, 0.12],
      [0.08, 0.12],
      [-0.08, -0.12],
      [0.08, -0.12],
    ];
    for (const [lx, lz] of legOffsets) {
      const leg = new THREE.Mesh(legGeo, coreMat);
      leg.position.set(lx, -0.14, lz);
      root.add(leg);
    }

    const tailSegments: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const segGeo = GeometryCache.getOrCreate(
        `echo:tail-${i}`,
        () => new RoundedBoxGeometry(0.11 - i * 0.02, 0.11 - i * 0.02, 0.14, 2, 0.04)
      );
      const seg = new THREE.Mesh(segGeo, tailMat);
      seg.position.set(0, 0.05 + i * 0.04, -0.24 - i * 0.13);
      root.add(seg);
      tailSegments.push(seg);
    }

    const crystalAnchor = new THREE.Object3D();
    crystalAnchor.position.set(0, 0.06, 0);
    root.add(crystalAnchor);

    return { root, tailSegments, crystalAnchor };
  },
};
