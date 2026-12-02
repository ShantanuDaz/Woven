/**
 * Strict color palette tokens from ART_BIBLE.md (Section 1).
 * Never use raw CSS/RGB primaries in Three.js materials.
 */
export const PALETTE = {
  // Sunlit Grass / Moss
  GRASS_BASE: 0x5c8d62,
  GRASS_TIPS: 0x78a873,
  GRASS_SHADED: 0x3a5e4b,

  // Weathered Architecture Stone
  STONE_SUNLIT: 0xd8d2c5,
  STONE_MID: 0xa6a29a,
  STONE_SLATE: 0x686b7a,

  // Terracotta / Warm Wood Accents
  TERRACOTTA: 0xc87d55,
  WOOD_WARM: 0x8f563b,

  // Aether Water / Glass
  AETHER_WATER: 0x5ba8a0,

  // Hero 1 (Cyan Resonance)
  HERO1_ACCENT: 0x38d9c0,
  HERO1_CORE: 0x99fff0,

  // Hero 2 (Amber Resonance)
  HERO2_ACCENT: 0xf2a649,
  HERO2_CORE: 0xffe29a,

  // Corrupted Static (Enemies / Collars)
  STATIC_VIOLET: 0x8b5cf6,
  STATIC_EYE: 0xe11d48,

  // Atmospheric Horizon / Fog
  FOG_MIST: 0xc9dce3,
  FOG_GOLDEN: 0xe8cfaf,

  // Light Rig (Section 2)
  HEMI_SKY: 0xbfe3f7,
  HEMI_GROUND: 0x4a4458,
  SUN_LIGHT: 0xfff0d4,
  RIM_LIGHT: 0x8ecae6,
} as const;
