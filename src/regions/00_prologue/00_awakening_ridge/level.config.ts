import { PALETTE } from '../../../core/Palette';
import type { LevelDefinition } from '../../../core/types';
import { europeRegionConfig } from '../../01_europe/region.config';

export const awakeningRidgeConfig: LevelDefinition = {
  id: '00_awakening_ridge',
  regionId: '01_europe',
  name: 'The Awakening Ridge',
  subtitle: 'Prologue · Level 0',
  biome: europeRegionConfig.biome,
  spawn: { x: 0, y: 0.9, z: 3.2 },
  weather: 'sunlit',
  platforms: [
    // Beat 1: Upper Sunlit Hilltop (Awakening beside Stasis Pods)
    {
      id: 'ridge-upper',
      x: 0,
      y: 0.9,
      z: 0,
      width: 11,
      height: 2.6,
      depth: 11,
      color: PALETTE.LIMESTONE_TOP,
      trimColor: PALETTE.GRASS_BASE,
    },
    // Broken cedar bridge approach stub (widened collider for forgiving jump)
    {
      id: 'ridge-bridge-west',
      x: 0,
      y: 0.85,
      z: -6.4,
      width: 4.4,
      height: 2.0,
      depth: 2.8,
      color: PALETTE.STONE_SUNLIT,
    },
    // Beat 3 & 4: Mid-Ridge Terrace (Echo Root Arch + Wildlife & Sentry Bot)
    {
      id: 'ridge-mid',
      x: 0,
      y: 0.45,
      z: -15.6,
      width: 12,
      height: 2.4,
      depth: 14.5,
      color: PALETTE.LIMESTONE_TOP,
      trimColor: PALETTE.GRASS_SHADED,
    },
    // Beat 5: Lower Symmetry Gate Overlook
    {
      id: 'ridge-gate',
      x: 0,
      y: 0,
      z: -29.5,
      width: 10.5,
      height: 2.4,
      depth: 11,
      color: PALETTE.LIMESTONE_TOP,
      trimColor: PALETTE.GRASS_BASE,
    },
  ],
  bridges: [
    // Weathered cedar bridge leading up to the jump gap
    {
      id: 'broken-cedar-start',
      from: { x: 0, y: 0.9, z: -5.0 },
      to: { x: 0, y: 0.88, z: -7.4 },
      width: 1.85,
    },
    // Cedar bridge descending from mid-ridge to the Symmetry Gate overlook
    {
      id: 'gate-bridge',
      from: { x: 0, y: 0.45, z: -22.5 },
      to: { x: 0, y: 0.05, z: -24.4 },
      width: 1.65,
    },
  ],
  symmetryPlates: [
    { id: 'gate-plate-left', x: -2.2, y: 0, z: -28.5 },
    { id: 'gate-plate-right', x: 2.2, y: 0, z: -28.5 },
  ],
  props: [
    // Beat 1: Open overgrown Stasis Pod + 2 intact sleeping-human Stasis Pods
    { type: 'openStasisPod', x: -1.8, y: 0.9, z: 2.6, scale: 1.0, rotationY: 0.35 },
    { type: 'stasisPod', x: -3.7, y: 0.9, z: 0.6, scale: 1.05, rotationY: 0.4 },
    { type: 'stasisPod', x: -3.4, y: 0.9, z: -1.8, scale: 1.05, rotationY: 0.25 },
    { type: 'tree', x: 4.1, y: 0.9, z: 2.2, scale: 1.1, rotationY: 0.5 },
    { type: 'tree', x: -4.2, y: 0.9, z: -3.6, scale: 1.0, rotationY: 1.2 },
    { type: 'pillar', x: 3.4, y: 0.9, z: -2.8, scale: 0.95 },

    // Beat 3: Glowing Root Arch mid-ridge
    { type: 'rootArch', x: 0, y: 0.45, z: -11.4, scale: 1.15 },
    { type: 'tree', x: 4.5, y: 0.45, z: -13.5, scale: 1.15, rotationY: 0.8 },
    { type: 'tree', x: -4.6, y: 0.45, z: -16.2, scale: 1.05, rotationY: 2.1 },

    // Beat 5: Coral-blossom tree hiding optional Lore Tablet + carved stone gate arch
    { type: 'tree', x: -4.2, y: 0.45, z: -20.6, scale: 1.12, rotationY: 1.7 },
    { type: 'arch', x: 0, y: 0, z: -33.2, scale: 1.15 },
    { type: 'pillar', x: -3.6, y: 0, z: -31.8, scale: 0.9, rotationY: 0.15 },
    { type: 'pillar', x: 3.6, y: 0, z: -31.8, scale: 0.9, rotationY: -0.15 },
  ],
  enemies: [
    // Beat 4: Single patrolling Sentry Bot on the mid-ridge trail
    { id: 'ridge-bot-01', x: 1.2, y: 0.45, z: -19.5, patrolRadius: 2.2 },
  ],
  wildlife: [
    // Beat 4: Static-collared forest fox blocking the mid-ridge trail
    { id: 'ridge-fox-01', kind: 'fox', x: -0.4, y: 0.45, z: -14.8 },
  ],
  collectibles: [],
  tablets: [
    {
      id: 'ridge-tablet-01',
      x: -4.6,
      y: 0.45,
      z: -21.8,
      title: 'Overgrown Stasis Log · Year 10',
      lines: [
        'Cycle 3,652: Canopy atmospheric scrubbers remain at 100%. Soil biodiversity has surpassed pre-collapse baselines.',
        'Note: One pod seal released early. If you are reading this, tread gently—the automated wardens still mistake movement for intrusion.',
      ],
    },
  ],
  distantScenery: [
    { kind: 'ruin', x: -24, y: 0.2, z: -38, scale: 0.95 },
    { kind: 'ruin', x: 24, y: 0.4, z: -48, scale: 1.05 },
    { kind: 'ruin', x: -18, y: 0.6, z: -58, scale: 0.9 },
    { kind: 'bot', x: -21, y: 0.4, z: -36, scale: 0.85 },
    { kind: 'bot', x: 22, y: 0.6, z: -46, scale: 0.9 },
  ],
};
