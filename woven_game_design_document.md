# WOVEN — Game Design & Technical Architecture Document

> **Story & Plot:** See [story.md](file:///home/shantanudas/Documents/GitHub/Woven/story.md) for the complete narrative, lore, and 75-level arc.

---

## 1. High-Level Overview

* **Title:** *Woven*
* **Genre:** 1–5 Player Online Co-op Diorama Action-Adventure & Puzzle Game
* **Platform:** Web Browser — **Desktop & Mobile** (Zero-install, zero-external-asset procedural build)
* **Setting:** **Bio-Terraformed Future Earth** — floating stone ruins, overgrown cities, and sunlit miniature dioramas.
* **Inspiration & Tone:** *Tunic*, *Monument Valley*, *Ori*, *Flow*, and Studio Ghibli. Sunlit, breezy, meditative, and hopeful—contrasting overgrown nature with dormant clean technology.
* **Logline:** When a well-intentioned Bio-Digital AI puts humanity into stasis to heal Earth, a party of 1–5 Awakened Heroes travels across seven bio-terraformed regions—running, jumping, dodging, and severing AI control links to free wildlife, power down machines, and unlock seven Master Keys—before facing a hidden human usurper in a 5-level finale alongside the emotionally awakened AI.

---

## 2. Visual Style & Performance: *Tunic*-Inspired Lean 3D

To achieve locked **60–120 FPS** across Desktop and Mobile browsers with **zero external 3D models or textures**, *Woven* follows the **Lean 3D** architecture (also documented in `.agents/skills/tunic-lean-3d-style/SKILL.md`):

* **Camera (Narrow-FOV Isometric Diorama):**
  * `THREE.PerspectiveCamera` with a narrow FOV (`28°–35°`) positioned at an elevated `45°` diagonal pitch (e.g., `(16, 18, 16)` relative to the local hero).
  * Gives the clean architectural look of isometric projection while preserving subtle depth cues so **jumping, ledge heights, and dodging distances** are immediately readable.
  * Smoothly follows the local player's hero (no forced camera zoom-out or physical tether leash).
* **Geometry & Shading:**
  * Crisp, flat-shaded geometric primitives (`BoxGeometry`, `CylinderGeometry`, `ConeGeometry`, `IcosahedronGeometry`, `OctahedronGeometry`) with `flatShading: true`.
  * Chunky, toy-like *Tunic* diorama proportions: clear walkable paths, stepped terraces, floating rock islands, and overgrown moss borders.
* **Lighting & High-Speed Effects (No Heavy Post-Processing):**
  * Warm golden-hour directional sunlight (`#ffdfb0`) + cool hemisphere fill (`#fff3d6` / `#263547`) + `FogExp2`.
  * **Blob Shadows:** Crisp dark translucent discs projected onto the ground beneath heroes, bots, wildlife, and airborne projectiles—fast on all GPUs and vital for judging jump landings.
  * **Additive Glow Halos:** Replace expensive full-screen `UnrealBloomPass` with emissive materials + lightweight `THREE.AdditiveBlending` glow meshes/sprites.
  * **`InstancedMesh` Batching & Object Pooling:** Repeated tiles, grass, props, and projectiles are batched into minimal draw calls with zero per-frame allocations in the hot loop.

---

## 3. Core Gameplay Mechanics & Co-op Systems

### 3.1 Movement, Action & Cross-Platform Controls
* **Free Exploration & Platforming:** Full `X, Y, Z` movement—running, jumping across floating stone ruins, and dodging attacks.
* **Desktop Controls:**
  * `W A S D`: Move aligned to diorama axes
  * `Mouse Cursor`: 360° aiming around the hero
  * `Left-Click`: Mind Sever (fire kinetic resonance orbs/pulses)
  * `Space`: Jump
  * `Shift`: Dodge / Roll
  * `Right-Click` / `Q` / `E`: Acquired Skills & Interact
* **Mobile Controls:**
  * Responsive on-screen touch HUD: Left virtual movement thumbstick, right aim/fire pad or auto-target assist, and dedicated touch buttons for **Jump**, **Dodge**, **Mind Sever**, and **Skills/Interact**.

### 3.2 Non-Lethal Severing & Skill Progression
* **Mind Sever (Non-Lethal):**
  * *Sentry Robots:* Severs their link to the Main AI, powering them down cleanly into dormant cyan sleep mode.
  * *Robotized Wildlife:* Shatters static collars/implants, freeing animals to return to the wild.
* **Organic Skill Acquisition:** Heroes do not start with fixed classes. As the party explores the **9 open-order levels** in each region, they collect required items and **acquire new skills and power-ups** along their Journey—expanding combat, traversal, and puzzle capabilities before facing **Level 10**.

### 3.3 1–5 Player Party, Multi-Journey & Mind Connection
* **Party & Scaling:** Supports **1 to 5 players** per Journey. Enemy counts, patrol density, and Overlord boss intensity scale dynamically with party size.
* **Formed Party & Multi-Journey Saves:**
  * Players form a party before starting a Journey; resuming that Journey requires the party to rejoin the Host.
  * Each user can maintain **multiple concurrent Journeys** with different groups of friends, each with its own independent timeline, unlocks, and progression.
* **Mind Connection:** Players move freely without any physical tether or distance leash. Their psychic bond will be represented visually and mechanically in a dedicated manner (to be designed as part of co-op skill synergy).

---

## 4. Progression Roadmap (75 Levels Total)

* **7 Regions × (9 Open-Order Levels + 1 Boss Level):**
  * Clearing a region unlocks the next region.
  * Within an unlocked region, the party can tackle **Levels 1–9 in any order** to gather key items and unlock skills/power-ups.
  * Collecting the region's requirements unlocks **Level 10 (The Overlord Boss Fight)** to activate that region's Master Key.
* **Region 7, Level 10:** Confrontation with the **Main AI**, followed by the Human Villain's malicious code hijack.
* **Extended Finale (5 Final Levels):** Fighting alongside the emotionally awakened Main AI (now humanity's guiding light) to defeat the Human Villain and wake the world.

---

## 5. Technical Architecture

### 5.1 Tech Stack
* **Build & UI:** Vite + React 19 + TypeScript (React used strictly for Lobby, Party/Journey UI, Mobile touch controls, and lightweight HUD—never re-rendering on gameplay frames).
* **3D Engine:** **Three.js** (Lean 3D imperative renderer + decoupled `60Hz` fixed-timestep simulation loop).
* **State & Persistence:**
  * **Zustand:** Instant reactive state updates for HUD, inventory, skill unlocks, and Journey selection.
  * **IndexedDB (`idb`):** Persistent storage for multiple Journeys, party rosters, region/level completion, acquired skills, and Journey timelines.
* **Multiplayer:** **PeerJS** (Host-authoritative WebRTC DataChannels: unreliable channel for `30–60Hz` player transforms/aiming, reliable channel for sever events, pickups, level transitions, and party sync).
* **Audio:** Native **Web Audio API** procedural synthesizer (zero `.mp3`/`.wav` assets).

### 5.2 Project Directory Structure
```text
woven/
├── index.html
├── story.md                        # Complete story & 75-level plot
├── woven_game_design_document.md   # This architecture & design doc
└── src/
    ├── main.tsx                    # React entry point
    ├── App.tsx                     # Lobby, Journey manager, HUD & Mobile controls
    ├── engine/                     # Central Lean 3D Render & Simulation Engine
    │   ├── GameEngine.ts           # Fixed 60Hz sim loop + Three.js render orchestration
    │   ├── SceneManager.ts         # Narrow-FOV camera, lights, FogExp2, InstancedMesh
    │   ├── InputManager.ts         # Desktop (WASD/Mouse) + Mobile touch virtual controls
    │   ├── Physics.ts              # Lightweight 2.5D cylinder/AABB terrain & jump collision
    │   ├── AudioSynth.ts           # Procedural Web Audio chimes, wind & sever pulses
    │   └── LevelLoader.ts          # Loads levels/<region>/<level>/ into the Render Engine
    ├── entities/
    │   ├── Hero.ts                 # Player movement, jump, dodge, Mind Sever, acquired skills
    │   ├── EnemyBot.ts             # Patrol AI, stun beams, non-lethal shutdown states
    │   ├── Wildlife.js/.ts         # Robotized animals & collar-freeing behavior
    │   └── Boss.ts                 # Overlord & Finale boss state machines
    ├── store/
    │   ├── useGameStore.ts         # Zustand store for instant reactive UI & active state
    │   └── journeyDb.ts            # IndexedDB (idb) persistence for multiple Journeys
    ├── network/
    │   ├── PeerManager.ts          # PeerJS Host/Client room codes & 1–5 player lifecycle
    │   └── NetSync.ts              # Host-authoritative snapshots & client interpolation
    └── levels/                     # Data-driven level modules (7 regions × 10 + 5 finale)
        └── <regionName>/
            └── <levelName>/
                ├── story.md        # Level-specific lore, dialogue & empathy beats
                ├── reference.md    # Layout notes, biome palette & mechanics checklist
                └── index.ts        # Typed level geometry, spawns, items & custom hooks
```

---

## 6. Implementation Milestones

1. **Milestone 1 — Lean 3D Engine & Vertical Slice Level:**
   - Install `three`, `@types/three`, `zustand`, `idb`, `peerjs`.
   - Build the central `GameEngine` + `SceneManager` (*Tunic* diorama camera, blob shadows, `InstancedMesh` tiles), `InputManager` (Desktop + Mobile on-screen controls), and `src/levels/region1/level1/`.
   - Playable hero with run, jump, dodge, Mind Sever pulse, and 1 test Sentry Bot / Wildlife entity.
2. **Milestone 2 — Zustand + IndexedDB Multi-Journey System:**
   - Journey creation/selection UI, party roster tracking, timeline logging, and instant IndexedDB persistence.
3. **Milestone 3 — PeerJS 1–5 Player Host-Authoritative Co-op:**
   - Host room code generation, party member verification, 30–60Hz transform sync, and party-size enemy scaling.
4. **Milestone 4 — Region 1 Complete (9+1 Levels & First Overlord):**
   - Skill acquisition system, level-select hub, 9 open-order levels, and Level 10 Overlord boss fight.
5. **Milestone 5 — Regions 2–7, Main AI Climax, 5-Level Finale & Audio Polish.**
