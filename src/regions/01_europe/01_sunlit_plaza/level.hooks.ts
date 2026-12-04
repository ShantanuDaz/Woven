import type { LevelHooks, LoadedLevel } from '../../../world/LevelLoader';

export const sunlitPiazzaHooks: LevelHooks = {
  onUpdate(_dt: number, elapsed: number, level: LoadedLevel): void {
    for (let i = 0; i < level.symmetryPlates.length; i++) {
      const plate = level.symmetryPlates[i];
      plate.ringMat.emissiveIntensity = plate.active
        ? 2.1
        : 1.1 + Math.sin(elapsed * 2.5 + i) * 0.25;
    }
  },
};
