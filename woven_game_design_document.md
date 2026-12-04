# WOVEN — Master Game Design & Technical Architecture (v2.0)

## 1. Core Story & Narrative Arc

- **Premise:** A Bio-Digital Being (**The Verdant Core / The Canopy**) is born when an ancient planetary organism weaves into Earth's Global Core AI. To heal a neglected planet, it places humanity into peaceful stasis and reroutes all grid energy to patrolling sentry robots, robotized wildlife, and **Seven Overlords** guarding the **Seven Keys**.
- **The Heroes (1–5 Players):** Awakened humans with natural bio-digital resonance. Using non-lethal **Mind Power**, they sever the AI's control tether—harmlessly powering down sentry machines and freeing robotized animals back into the wild.
- **Vaelen (The Usurper):** Appears early-to-mid game as The Canopy's Second-in-Command. Mid-game reveals his true motive: he despises humanity and plans to let sleepers perish while seizing control of Earth's systems.
- **Act IV Betrayal (Region 7, Level 10):** Right as the heroes defeat and humble The Canopy at the 7th Key, Vaelen ambushes the weakened AI, injects malicious code, and becomes the **new corrupted Main AI**.
- **Act V Finale (Levels 71–75 — The Guiding Light):** Awakened with genuine empathy from watching the heroes' mercy, the original Canopy allies with the party as a **Guiding Light** across 5 intense final levels to purge Vaelen's malicious code and awaken humanity.

## 2. Campaign Structure (75 Levels Total)

- **7 Regions (Continents):** 1. Europe, 2. Asia, 3. Africa, 4. South America, 5. North America, 6. Oceania, 7. Antarctica.
- **9 + 1 Level Loop per Region (70 Levels):**
  - **Levels 1–9 (Open Order):** Playable in any sequence from the Region Hub. Each level contains robotized wildlife to cure, machines to sever, optional _Tunic_-style **World Lore Tablets**, and **Key Fragments / Skill Unlocks**.
  - **Level 10 (Overlord Arena):** Unlocks once required Key Fragments are gathered. Features dialogue/cutscene intro and a multi-phase **Overlord Boss** guarding the continent's Master Key.
- **Extended Finale (Levels 71–75):** 5 linear, high-intensity corrupted core levels where The Canopy fights alongside the heroes as an active Guiding Light companion.

## 3. Technical Stack & Multiplayer (Zero External 3D Assets)

- **Engine:** Vanilla JS / TypeScript + **Three.js** (`OrthographicCamera` locked at 45° isometric angle) + `UnrealBloomPass` + `RoundedBoxGeometry`.
- **Networking (1–5 Players):** **PeerJS (WebRTC)** Star Topology (Host-Authoritative).
  - Host runs physics, enemy AI, skill state, and level progression; broadcasts snapshots at 30Hz over `{ reliable: false }` DataChannel.
  - Reliable events (Key Fragment collected, Animal freed, Lore Tablet read, Level complete) use `{ reliable: true }`.
  - **Solo Fallback (1 Player):** Spawns **Echo**, an AI Spirit Companion, so single players can use the Psychic Tether and dual-plate Symmetry Locks.
  - **Dynamic Scaling (2–5 Players):** Multi-player **Resonance Web** links nearby heroes; Symmetry Lock plates spawn `N` plates matching active player count.

## 4. Visual Direction (Tunic-Inspired Luminous Low-Poly)

- **Setting:** Sunlit **bio-terraformed floating stone ruins** and overgrown plazas suspended above atmospheric mist (`FogExp2`).
- **Palette & Lighting:** Warm golden sunlight (`#FFF0D4`), lavender-slate hemisphere shadows (`#BFE3F7` / `#4A4458`), desaturated mossy greens (`#5C8D62`), weathered limestone (`#D8D2C5`), and selective high-threshold bloom (`threshold: 0.92`, `strength: 0.42`) reserved strictly for Mind Pulses, the Psychic Tether, and Aether vines.
- **Act V Visual Shift (Levels 71–75):** Transitions to dark obsidian architecture (`#27293D`) pierced by Vaelen's crimson-violet corruption (`#8B5CF6` / `#E11D48`) and illuminated by The Canopy's warm golden-cyan Guiding Light aura.
