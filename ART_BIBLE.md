# WOVEN — Visual & Art Direction Bible (Tunic-Inspired Luminous Low-Poly)

## 1. Strict Color Palette (NEVER use raw CSS/RGB primaries)

All materials MUST pull from this curated palette:

- **Sunlit Grass / Moss:** `#5C8D62` (base), `#78A873` (sun-kissed tips), `#3A5E4B` (shaded grass)
- **Weathered Architecture Stone:** `#D8D2C5` (sunlit limestone), `#A6A29A` (mid-tone), `#686B7A` (shadowed slate)
- **Terracotta / Warm Wood Accents:** `#C87D55`, `#8F563B`
- **Aether Water / Glass:** `#5BA8A0` with `roughness: 0.15`, `metalness: 0.1`
- **Hero 1 (Cyan Resonance):** `#38D9C0` (body accent), `#99FFF0` (emissive core)
- **Hero 2 (Amber Resonance):** `#F2A649` (body accent), `#FFE29A` (emissive core)
- **Corrupted Static (Enemies/Collars):** `#8B5CF6` (violet static), `#E11D48` (alert eye only)
- **Atmospheric Horizon / Fog:** `#C9DCE3` (daylight mist) or `#E8CFAF` (golden hour)

## 2. Lighting & Post-Processing Pipeline (Mandatory Setup)

- **Renderer:** `ACESFilmicToneMapping`, `toneMappingExposure = 1.05`, `PCFSoftShadowMap` (2048x2048).
- **Depth Fog:** `THREE.FogExp2(0xC9DCE3, 0.014)` matching `scene.background` so distant city edges dissolve softly like a miniature tilt-shift diorama.
- **Light Rig:**
  1. `HemisphereLight(0xBFE3F7, 0x4A4458, 0.85)` — ensures shadows are rich lavender-slate, NEVER pitch black.
  2. `DirectionalLight(0xFFF0D4, 2.1)` — warm afternoon sun angled to cast long diagonal shadows across isometric tiles.
  3. `DirectionalLight(0x8ECAE6, 0.55)` — opposite cool rim light to separate character silhouettes from floors.
- **Selective Bloom (`UnrealBloomPass`):**
  - `strength = 0.42`, `radius = 0.55`, `threshold = 0.92`.
  - ONLY glowing elements (Psychic Tether, energy pulses, Aether runes, Symmetry Plates) may exceed `emissiveIntensity: 1.5`. World geometry must stay below `0.85` luminance so it never blooms.

## 3. Geometry & Silhouette Rules (No Raw Boxes)

- **No Sharp Cubes:** Never use raw `THREE.BoxGeometry` for buildings, pillars, or terrain blocks. Import `RoundedBoxGeometry` from `three/addons/geometries/RoundedBoxGeometry.js` with `radius = 0.06` and `segments = 2` so every edge catches a soft specular rim.
- **Compound Silhouettes:** Every prop (tree, ruin, bot, animal) must be composed of at least 3–5 layered sub-shapes with slight scale/rotation asymmetry. Never place identical unrotated primitives side-by-side.
- **Material Finish:** Use `MeshStandardMaterial` with `roughness: 0.78`, `metalness: 0.05`, and `flatShading: false` on rounded/organic shapes (`flatShading: true` ONLY on faceted crystal keys and rocks).

## 4. Juice, Motion & Atmosphere (Alive World Rules)

- **Swaying Foliage:** Grass tufts and vines must gently oscillate using `Math.sin(time * 2.0 + worldX * 0.5)`.
- **Floating Spores:** Every scene must include a subtle `THREE.Points` particle field of 150 golden pollen/Aether motes drifting upward slowly.
- **Tactile Feedback:**
  - Character movement must tilt (`rotation.z` / `rotation.x` lean into velocity) and bob vertically (`Math.abs(Math.sin(walkCycle)) * 0.08`).
  - Firing an energy pulse must trigger a 2-frame squash-and-stretch scale pulse on the caster and spawn 6–8 tiny fading spark particles on impact.
