import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { PALETTE } from '../engine/Palette';

export interface ArticulatedHumanParts {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  capeGroup: THREE.Group;
  cloakMat: THREE.MeshStandardMaterial;
  tunicMat: THREE.MeshStandardMaterial;
}

export interface HumanRigOptions {
  cloakColor?: number;
  tunicColor?: number;
  skinColor?: number;
  hairColor?: number;
  bootColor?: number;
  withCloak?: boolean;
}

/**
 * Builds a properly proportioned, articulated stylized low-poly human
 * (head with hair & eyes, neck, torso with belt, shoulders, arms, hands,
 * back cape that never clips arms, legs, and boots).
 */
export function buildArticulatedHuman(opts: HumanRigOptions = {}): ArticulatedHumanParts {
  const root = new THREE.Group();

  const cloakMat = new THREE.MeshStandardMaterial({
    color: opts.cloakColor ?? PALETTE.HERO1_ACCENT,
    roughness: 0.78,
    metalness: 0.05,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    color: opts.tunicColor ?? PALETTE.STONE_SUNLIT,
    roughness: 0.78,
    metalness: 0.05,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: opts.skinColor ?? 0xe8c3a9,
    roughness: 0.75,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: opts.hairColor ?? 0x3b2f2f,
    roughness: 0.85,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
  const bootMat = new THREE.MeshStandardMaterial({
    color: opts.bootColor ?? PALETTE.WOOD_WARM,
    roughness: 0.82,
    metalness: 0.05,
  });

  // Legs (pivoted at hip y = 0.68)
  const legL = new THREE.Group();
  legL.position.set(-0.12, 0.68, 0);
  const thighL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.36, 8), bootMat);
  thighL.position.y = -0.18;
  const shinL = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.32, 8), bootMat);
  shinL.position.y = -0.5;
  const footL = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.1, 0.22, 2, 0.03), bootMat);
  footL.position.set(0, -0.63, 0.04);
  thighL.castShadow = shinL.castShadow = footL.castShadow = true;
  legL.add(thighL, shinL, footL);
  root.add(legL);

  const legR = new THREE.Group();
  legR.position.set(0.12, 0.68, 0);
  const thighR = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.36, 8), bootMat);
  thighR.position.y = -0.18;
  const shinR = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.065, 0.32, 8), bootMat);
  shinR.position.y = -0.5;
  const footR = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.1, 0.22, 2, 0.03), bootMat);
  footR.position.set(0, -0.63, 0.04);
  thighR.castShadow = shinR.castShadow = footR.castShadow = true;
  legR.add(thighR, shinR, footR);
  root.add(legR);

  // Torso group (pivots at waist y = 0.68)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.68, 0);
  root.add(torsoGroup);

  const hips = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.18, 0.24, 2, 0.05), tunicMat);
  hips.position.y = 0.06;
  hips.castShadow = true;
  torsoGroup.add(hips);

  // Belt accent
  const belt = new THREE.Mesh(new RoundedBoxGeometry(0.39, 0.08, 0.26, 2, 0.03), bootMat);
  belt.position.y = 0.14;
  torsoGroup.add(belt);

  const chest = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.42, 0.26, 2, 0.06), tunicMat);
  chest.position.y = 0.35;
  chest.castShadow = chest.receiveShadow = true;
  torsoGroup.add(chest);

  // Back Cape + Shoulder Mantle (never clips swinging arms)
  const capeGroup = new THREE.Group();
  capeGroup.position.set(0, 0.52, -0.14);
  if (opts.withCloak !== false) {
    const shoulders = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.12, 0.28, 2, 0.05), cloakMat);
    shoulders.position.set(0, 0.02, 0.14);
    shoulders.castShadow = true;
    const cape = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.68, 0.06, 2, 0.03), cloakMat);
    cape.position.set(0, -0.32, -0.02);
    cape.rotation.x = 0.14;
    cape.castShadow = true;
    capeGroup.add(shoulders, cape);
  }
  torsoGroup.add(capeGroup);

  // Shoulders & Arms
  const armL = new THREE.Group();
  armL.position.set(-0.27, 0.5, 0);
  const upperArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.28, 8), tunicMat);
  upperArmL.position.y = -0.14;
  const foreArmL = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 8), skinMat);
  foreArmL.position.y = -0.36;
  const handL = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  handL.position.y = -0.5;
  upperArmL.castShadow = foreArmL.castShadow = true;
  armL.add(upperArmL, foreArmL, handL);
  torsoGroup.add(armL);

  const armR = new THREE.Group();
  armR.position.set(0.27, 0.5, 0);
  const upperArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.28, 8), tunicMat);
  upperArmR.position.y = -0.14;
  const foreArmR = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.24, 8), skinMat);
  foreArmR.position.y = -0.36;
  const handR = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
  handR.position.y = -0.5;
  upperArmR.castShadow = foreArmR.castShadow = true;
  armR.add(upperArmR, foreArmR, handR);
  torsoGroup.add(armR);

  // Neck, Head, Hair & Expressive Eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.58, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.12, 8), skinMat);
  neck.position.y = 0.04;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 2), skinMat);
  head.position.y = 0.22;
  head.castShadow = head.receiveShadow = true;

  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.215, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.23;
  hairCap.rotation.x = -0.22;

  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
  eyeL.position.set(-0.07, 0.22, 0.18);
  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
  eyeR.position.set(0.07, 0.22, 0.18);

  headGroup.add(neck, head, hairCap, eyeL, eyeR);
  torsoGroup.add(headGroup);

  return {
    root,
    torsoGroup,
    headGroup,
    armL,
    armR,
    legL,
    legR,
    capeGroup,
    cloakMat,
    tunicMat,
  };
}
