import { REGION_PALETTES, type RegionPalette } from '../../core/Palette';
import type { LevelBiome } from '../../core/types';

export interface RegionConfig {
  id: string;
  name: string;
  palette: RegionPalette;
  biome: LevelBiome;
  overlordName: string;
  ambientToneHz: number;
}

const p = REGION_PALETTES['01_europe'];

export const europeRegionConfig: RegionConfig = {
  id: '01_europe',
  name: 'Europe — Sunlit Limestone Ruins',
  palette: p,
  biome: {
    skyColor: p.skyZenith,
    fogColor: p.skyHorizon,
    fogDensity: 0.0,
    sunColor: p.sunColor,
    hemiSky: 0xcfefff,
    hemiGround: p.shadowFill,
    grassColor: p.grassTop,
  },
  overlordName: 'Chronos Sentinel',
  ambientToneHz: 220,
};
