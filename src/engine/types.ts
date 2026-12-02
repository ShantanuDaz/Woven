export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface PlatformDef {
  id: string;
  x: number;
  y: number; // top surface Y
  z: number;
  width: number;
  height: number; // thickness extending downward from y
  depth: number;
  color: number;
  trimColor?: number;
  floating?: boolean;
  bobAmplitude?: number;
  bobSpeed?: number;
}

export interface PropDef {
  type: 'pillar' | 'arch' | 'tree' | 'ruinWall' | 'stasisPod' | 'crystal';
  x: number;
  y: number;
  z: number;
  scale?: number;
  rotationY?: number;
  color?: number;
}

export interface EnemySpawnDef {
  id: string;
  x: number;
  y: number;
  z: number;
  patrolRadius: number;
}

export interface WildlifeSpawnDef {
  id: string;
  kind: 'fox' | 'deer';
  x: number;
  y: number;
  z: number;
}

export interface CollectibleDef {
  id: string;
  kind: 'shard' | 'empathyHeart';
  x: number;
  y: number;
  z: number;
}

export interface TabletDef {
  id: string;
  x: number;
  y: number;
  z: number;
  title: string;
  lines: string[];
}

export interface LevelBiome {
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  hemiSky: number;
  hemiGround: number;
  grassColor: number;
}

export interface LevelDefinition {
  id: string;
  regionId: string;
  name: string;
  subtitle: string;
  biome: LevelBiome;
  spawn: Vec3;
  platforms: PlatformDef[];
  props: PropDef[];
  enemies: EnemySpawnDef[];
  wildlife: WildlifeSpawnDef[];
  collectibles: CollectibleDef[];
  tablets: TabletDef[];
}

export interface HeroInputState {
  moveX: number; // -1..1 screen-right
  moveZ: number; // -1..1 screen-down
  aimX: number;  // world X
  aimZ: number;  // world Z
  hasPointerAim: boolean;
  jumpPressed: boolean;
  dodgePressed: boolean;
  firePressed: boolean;
  interactPressed: boolean;
}
