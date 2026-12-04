import * as THREE from 'three';
import { PALETTE, REGION_PALETTES, type RegionPalette } from '../core/Palette';

const materialCache = new Map<string, THREE.Material>();

// Mutable uniform colors updated by MaterialLibrary.applyRegionPalette()
const activePalette = {
  grassTop: new THREE.Color(REGION_PALETTES['01_europe'].grassTop),
  grassBase: new THREE.Color(REGION_PALETTES['01_europe'].grassBase),
  stoneTop: new THREE.Color(REGION_PALETTES['01_europe'].stoneTop),
  stoneUnderside: new THREE.Color(REGION_PALETTES['01_europe'].stoneUnderside),
  water: new THREE.Color(REGION_PALETTES['01_europe'].water),
};

interface GradientUniformPair {
  top: THREE.Color;
  bottom: THREE.Color;
}

/**
 * Tunic-inspired vertical painted-gradient shader with subtle micro-grain.
 */
function buildGradientMaterial(
  key: string,
  pair: GradientUniformPair,
  minY: number,
  maxY: number,
  roughness = 0.85,
  flatShading = false
): THREE.MeshStandardMaterial {
  const cached = materialCache.get(key);
  if (cached) return cached as THREE.MeshStandardMaterial;

  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness,
    metalness: 0.0,
    flatShading,
  });

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTopColor = { value: pair.top };
    shader.uniforms.uBottomColor = { value: pair.bottom };
    shader.uniforms.uMinY = { value: minY };
    shader.uniforms.uMaxY = { value: maxY };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vWorldPos;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uTopColor;
        uniform vec3 uBottomColor;
        uniform float uMinY;
        uniform float uMaxY;
        varying vec3 vWorldPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float h = smoothstep(uMinY, uMaxY, vWorldPos.y);
        float grain = (fract(sin(dot(vWorldPos.xz, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.035;
        diffuseColor.rgb = mix(uBottomColor, uTopColor, h) + grain;`
      );
  };

  mat.customProgramCacheKey = () => key;
  mat.userData.sharedResource = true;
  materialCache.set(key, mat);
  return mat;
}

export function createGradientMaterial(
  topHex: number,
  bottomHex: number,
  minY: number,
  maxY: number,
  roughness = 0.85,
  flatShading = false
): THREE.MeshStandardMaterial {
  const key = `grad:${topHex}:${bottomHex}:${minY.toFixed(2)}:${maxY.toFixed(2)}:${roughness}:${flatShading}`;
  return buildGradientMaterial(
    key,
    { top: new THREE.Color(topHex), bottom: new THREE.Color(bottomHex) },
    minY,
    maxY,
    roughness,
    flatShading
  );
}

export const MaterialLibrary = {
  createGradientMaterial,

  applyRegionPalette(palette: RegionPalette): void {
    activePalette.grassTop.setHex(palette.grassTop);
    activePalette.grassBase.setHex(palette.grassBase);
    activePalette.stoneTop.setHex(palette.stoneTop);
    activePalette.stoneUnderside.setHex(palette.stoneUnderside);
    activePalette.water.setHex(palette.water);

    const waterMat = materialCache.get('std:aether-water') as
      | THREE.MeshStandardMaterial
      | undefined;
    if (waterMat) {
      waterMat.color.setHex(palette.water);
      waterMat.emissive.setHex(palette.water);
    }

    for (const [key, mat] of materialCache.entries()) {
      if (key.startsWith('region:cliff:')) {
        (mat as THREE.MeshStandardMaterial).emissive.setHex(palette.stoneUnderside);
      }
    }
  },

  getGrassMaterial(minY = -0.35, maxY = 0.2): THREE.MeshStandardMaterial {
    const key = `region:grass:${minY.toFixed(2)}:${maxY.toFixed(2)}`;
    return buildGradientMaterial(
      key,
      { top: activePalette.grassTop, bottom: activePalette.grassBase },
      minY,
      maxY,
      0.85,
      false
    );
  },

  getLimestoneCliffMaterial(minY = -3.4, maxY = 0.1): THREE.MeshStandardMaterial {
    const key = `region:cliff:${minY.toFixed(2)}:${maxY.toFixed(2)}`;
    const mat = buildGradientMaterial(
      key,
      { top: activePalette.stoneTop, bottom: activePalette.stoneUnderside },
      minY,
      maxY,
      0.85,
      false
    );
    // Lift shadowed undersides gently
    mat.emissive.copy(activePalette.stoneUnderside);
    mat.emissiveIntensity = 0.14;
    return mat;
  },

  getRuinsStoneMaterial(): THREE.MeshStandardMaterial {
    return buildGradientMaterial(
      'region:ruins-stone',
      { top: activePalette.stoneTop, bottom: activePalette.stoneUnderside },
      -0.6,
      2.6,
      0.85,
      false
    );
  },

  getBrassMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:warm-brass';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.WARM_BRASS,
      roughness: 0.36,
      metalness: 0.65,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getTerracottaMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:terracotta';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.TERRACOTTA,
      roughness: 0.85,
      metalness: 0.0,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getAetherWaterMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:aether-water';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: activePalette.water,
      emissive: activePalette.water,
      emissiveIntensity: 0.55,
      roughness: 0.12,
      metalness: 0.1,
      transparent: true,
      opacity: 0.9,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getStasisGlassMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:stasis-glass';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    // Avoid transmission > 0 so Three.js never triggers a second full-scene render pass
    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.AETHER_WATER,
      emissive: 0x7ef9e5,
      emissiveIntensity: 0.18,
      transparent: true,
      opacity: 0.35,
      roughness: 0.12,
      metalness: 0.1,
      depthWrite: false,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getRootGlowMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:root-glow';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.RESONANCE_CYAN,
      emissive: PALETTE.RESONANCE_CYAN,
      emissiveIntensity: 1.6,
      roughness: 0.25,
      metalness: 0.05,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getWoodMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:wood-warm';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.WOOD_WARM,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getDarkWoodMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:wood-dark';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.WOOD_DARK,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getSandyOchreMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:sandy-ochre';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.SANDY_OCHRE,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getFlagstoneMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:flagstone-sunlit';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.FLAGSTONE_SUNLIT,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },

  getRopeMaterial(): THREE.MeshStandardMaterial {
    const key = 'std:rope-tan';
    const cached = materialCache.get(key);
    if (cached) return cached as THREE.MeshStandardMaterial;

    const mat = new THREE.MeshStandardMaterial({
      color: PALETTE.ROPE_TAN,
      roughness: 0.85,
      metalness: 0.0,
      flatShading: false,
    });
    mat.userData.sharedResource = true;
    materialCache.set(key, mat);
    return mat;
  },
};
