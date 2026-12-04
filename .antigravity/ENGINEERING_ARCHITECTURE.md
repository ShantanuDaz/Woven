# WOVEN — Engineering Architecture & Performance Standard

## 1. Project Folder Structure

Campaign scope: **Level 0 (Prologue) + 7 Regions × (9 Open Levels + 1 Overlord) + 5 Act V Finale Levels = 76 Levels**.

```text
src/
├── core/
│   ├── Engine.js              # WebGLRenderer, OrthographicCamera (45°), EffectComposer, resize
│   ├── GameLoop.js            # Clamped dt (<= 0.05), fixed simulation step + render
│   ├── EventBus.js            # Decoupled pub/sub (ENTITY_SEVERED, KEY_UNLOCKED, CAPTION_SHOW)
│   └── AssetDisposal.js       # Recursive .dispose() for level geometries, materials & textures
├── graphics/
│   ├── MaterialLibrary.js     # Singleton cached materials, gradient shaders & region palette swap
│   ├── GeometryCache.js       # Shared base geometries (Map cache)
│   └── ParticleSystem.js      # Pre-allocated GPU particle pool (pollen, footsteps, sever sparks)
├── world/
│   ├── IslandBuilder.js       # Builds 4-layer terraced floating dioramas from level.config.js
│   ├── FoliageScatter.js      # Single-draw-call InstancedMesh grass, wildflowers & multi-color trees
│   └── LevelLoader.js         # Disposes current level, mounts next level from config + hooks
├── entities/
│   ├── CharacterFactory.js    # Iconic Hero rig (1–5 co-op accents) + Echo solo companion
│   ├── EntityManager.js       # Bots, wildlife, Overlords, squared-distance spatial checks
│   └── TetherSystem.js        # Dynamic 2–5 player Resonance Web + N-plate Symmetry Locks
├── combat/
│   ├── SkillRegistry.js       # Organic skills: MindSever, Dash, TetherSlingshot, Shield, Burst
│   └── ProjectilePool.js      # Fixed pool (50 orbs); toggle .visible instead of scene.add/remove
├── network/
│   ├── PeerManager.js         # PeerJS Star Topology (Host-Authoritative, 1–5 players)
│   └── StateSerializer.js     # Compact 30Hz state snapshots (unreliable) + events (reliable)
├── audio/
│   └── SoundSynth.js          # Zero-asset Web Audio API synthesizer (chimes, wind, pads, pulses)
├── state/
│   └── CampaignState.js       # Tutorial flag, 7 Regions, 9+1 unlock state, PartySkills, localStorage
├── ui/
│   ├── LobbyUI.js             # Minimal floating Title + Solo/Party (2–5) overlay over live 3D world
│   ├── HUDController.js       # Minimal HUD, bottom captions, diegetic prompts, Lore Tablet reader
│   ├── DialogueOverlay.js     # Boss, Vaelen & Canopy dialogue box with animated geometric sigil
│   └── CinematicPlayer.js     # Canvas2D wireframe/constellation cinematics (Mid-Game, Act IV, V)
└── regions/
    ├── 00_prologue/
    │   └── 00_awakening_ridge/# Level 0: Live lobby vista + 2–3 min interactive tutorial ridge
    │       ├── story.md
    │       ├── level.config.js
    │       └── level.hooks.js
    ├── 01_europe/
    │   ├── region.config.js   # Biome palette overrides, ambient audio, Overlord metadata
    │   ├── 01_sunlit_plaza/   # (story.md, level.config.js, level.hooks.js)
    │   └── 10_overlord/       # Level 10 Boss Arena
    ├── 02_asia/ ... 07_antarctica/
    └── 08_act5_core_finale/   # Levels 71–75 (Guiding Light finale vs. Vaelen)
main.js                        # Thin bootstrapper (< 80 lines)
```

## 2. Data-Driven Level Contract

- `level.config.js` contains **only declarative data** (`islands`, `bridges`, `paths`, `spawns`, `tablets`, `symmetryPlates`, `stasisPods`, `distantScenery`). Never write Three.js mesh code inside a level config.
- `LevelLoader.js` reads `level.config.js`, builds geometry via `IslandBuilder.js` + `FoliageScatter.js`, and attaches optional lifecycle hooks (`onEnter`, `onUpdate`, `onComplete`) from `level.hooks.js`.
- `story.md` sits beside every level to document captions, Lore Tablet text, and emotional beats.

## 3. 60 FPS Performance Rules

1. **Zero-Allocation Loop:** Pre-allocate module-level scratch objects (`const _v1 = new THREE.Vector3()`, `_m4 = new THREE.Matrix4()`). Never allocate inside `update(dt)`.
2. **In-Place Tether Buffer:** Update the Psychic Tether's pre-allocated `BufferGeometry` vertex array in-place (`posAttr.needsUpdate = true`). Never dispose/recreate `TubeGeometry` per frame.
3. **Draw-Call Batching:** All grass, wildflowers, pebbles, and repeated tree canopies MUST use `THREE.InstancedMesh`. Share materials via `MaterialLibrary.js`.
4. **Object Pooling:** Projectiles and particles are pre-allocated at startup and recycled via `.visible` flags.
5. **Fast Math:** Use `.distanceToSquared()` instead of `.distanceTo()` in collision/proximity loops. Clamp `dt = Math.min(rawDt, 0.05)`.
6. **GPU Cleanup:** `LevelLoader.js` MUST call `AssetDisposal.disposeGroup(levelRoot)` before mounting a new level so RAM stays flat across all 76 levels.

## 4. PeerJS Networking (1–5 Players, Host-Authoritative)

- **Star Topology:** Player 1 (Host) runs authoritative physics, AI, and `CampaignState`. Players 2–5 (Guests) connect only to Host.
- **Dual Channels:**
  - `{ reliable: false }`: 30Hz movement inputs (Guest → Host) and world snapshots (Host → Guests).
  - `{ reliable: true }`: Join cloak accent/name, Entity severed, Key Fragment collected, Level/Cinematic transitions.
- **Client Feel:** Guests predict local movement immediately and `lerp` remote players/entities toward Host snapshots.
