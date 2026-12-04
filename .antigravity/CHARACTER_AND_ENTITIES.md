# WOVEN — Soft Geometric Hero, Echo & Entity Rig Specification

## 1. The Iconic Hero Silhouette (`src/entities/CharacterFactory.js`)

Built from clean, charming **soft basic shapes** (`height ≈ 1.45 units`) that read clearly from a 45° isometric view. Co-op players (1–5) share this exact silhouette with swapped cloak accent colors from `COLOR_SYSTEM.md`.

```text
CharacterRoot
├── ShadowDisc (CircleGeometry at y=0.01, soft dark slate, opacity 0.32)
├── BodyPivot (leans 10° into velocity, gentle walk bob)
│   ├── PonchoMesh (smooth truncated ConeGeometry in Saffron-Crimson #E85D4A + Gold hem band #F59E0B)
│   ├── ScarfRoot (3 chained small RoundedBox/Capsule segments lerping smoothly behind velocity)
│   ├── LeftArmPivot / RightArmPivot (CapsuleGeometry sleeves)
│   ├── ResonanceLantern (small glowing cyan RoundedBox/Octahedron #2EE6D6; Tether anchor)
│   └── HeadPivot
│       ├── ExplorerHood (soft RoundedBoxGeometry #F5EFE6 framing the face cleanly)
│       ├── FacePlate (inset soft RoundedBox #E8B896 with two crisp dark-slate dot eyes #1E2430)
└── LeftLegPivot / RightLegPivot (dark-brown CapsuleGeometry boots swinging with sin(walkCycle))
```

## 2. Echo (Solo Spirit Companion)

When `playerCount === 1`, spawn **Echo** as a cute, minimalist **soft-cuboid fox spirit**: rounded-cuboid torso and head, two small pointed **cone** ears, four tiny capsule legs, and a glowing cyan trailing tail (`#2EE6D6`) that connects cleanly to the hero's smooth curved Psychic Tether.

## 3. Dynamic Tether & Symmetry Medallions (`TetherSystem.js`)

- Smooth curved elastic ribbon connecting `ResonanceLantern` anchors across 2–5 players (or Hero + Echo), intentionally contrasting against the crisp geometric world.
- Spawn `max(2, activePlayerCount)` raised rounded-stone Symmetry Medallions around gates and shrines.

## 4. Wildlife, Sentry Bots, Vaelen & The Canopy

- **Wildlife (Birds, Foxes, Deer):** Charming minimalist combinations of rounded cuboids, cones (beaks/ears), and capsules (legs). Corrupted creatures wear a clean rotating violet ring (`#9333EA`) that shatters into golden sparks when severed.
- **Sentry Bots:** Friendly-minimalist rounded-cuboid head/chassis with a single expressive screen eye (crimson `#F43F5E` when patrolling, calm teal `#14B8A6` when powered down) and 3–4 simple articulated cylinder/capsule legs.
- **Sleeping Citizens:** Simple curled capsule/rounded-block figures in muted pastel colors resting calmly inside cylindrical Stasis Pods.
- **Vaelen:** Taller (`1.75 units`), sleek sharp-beveled obsidian-slate conical cloak (`#27293D`) and glowing violet-crimson staff.
- **The Canopy (Act V):** Floating layered geometric lotus/octahedron light-core emitting calm emerald-cyan protection.
