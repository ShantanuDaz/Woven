# WOVEN — Soft Geometric Minimalism & Grounded Forest Standard

## 1. Visual Vocabulary: Soft Basic Shapes

Every 3D asset in _Woven_ is built from clean, deliberate **basic geometric primitives** with soft matte clay shading (`MeshStandardMaterial`, `roughness: 0.85`, `metalness: 0.0`, `flatShading: false`):

- **Rounded Cuboids (`RoundedBoxGeometry`):** The foundation for stepped limestone terraces, grass plateaus, path tiles, bridges, stone arches, cuboid tree canopies, and heads/torsos. **Performance Rule:** Always use `segments: 2` (bevel radius `0.06–0.14` proportional to size) and cache shared geometries in `GeometryCache.js` so 1–5 players stay locked at 60 FPS.
- **Clean Cones, Cylinders & Capsules:** Use smooth `ConeGeometry` (16–20 radial segments) for pine trees, explorer ponchos, and roofs; `CylinderGeometry` for tree trunks, pillars, and Stasis Pod capsules; `CapsuleGeometry` for limbs, birds, and organic accents.
- **Contrast Rule (Magic vs. Architecture):** Keep the entire physical world built from quiet, clean geometric shapes—reserve **smooth, flowing curves** (`TubeGeometry` / spline ribbons) exclusively for the **Psychic Tether and trailing scarf** so resonance feels unmistakable.

## 2. Warm Low-Angle Sunlight & Clay Bounce Lighting (`src/core/Engine.js`)

Simple shapes rely 90% on lighting and shadow to look peaceful and handcrafted:

- **Low-Angle Golden Sun:** `DirectionalLight` (`#FFF0CC`, `intensity: 2.6`) positioned at a low diagonal angle (`[22, 18, 12]`) casting long, crisp soft-edged shadows (`PCFSoftShadowMap`, `2048×2048`, `shadow.bias: -0.0005`, `shadow.normalBias: 0.03`).
- **Soft Clay Bounce Fill:** Pair with `HemisphereLight` (`#CFEFFF` sky, `#8C6B78` warm muted plum-slate ground bounce, `intensity: 0.85`) so shadowed faces take on a gentle warm-to-cool pastel gradient instead of turning pitch black.
- **Camera Framing & Horizon Sky:** Lock the 45° `OrthographicCamera` tightly (`frustumSize: 11.5–13.0`, `near: 1`, `far: 120`) on the walkable clearing so the screen stays filled with grounded world during gameplay. In panoramic lobby shots, show a clean cerulean-to-cream sky gradient (`#7EC0E8` top → `#F5EFE0` warm cream horizon) above the distant treeline with soft distance fog (`THREE.Fog(horizonHex, 42, 105)`).
- **Subtle Post-Processing:** `RenderPass` → subtle `GTAOPass`/`SSAOPass` (soft crevice darkening) → restrained `UnrealBloomPass` (`threshold: 0.96, strength: 0.28, radius: 0.4`) → `OutputPass` (`ACESFilmicToneMapping`, `exposure: 1.02`).

## 3. Grounded Forest Worlds & Walkable Clearings (`IslandBuilder.js`, `FoliageScatter.js`)

NEVER build floating islands in the sky or leave empty void around the camera edges. Every level takes place on **solid, continuous ground**:

- **Continuous Ground Plane:** Render an expansive base grass/earth terrain extending well beyond the camera frustum so the player never sees a floating edge or blank sky void below the map.
- **Walkable Clearing & Trails:** Carve each level's playable space out of wide, uncluttered sunlit grass planes connected by neat rows of slightly raised rounded ochre stone/dirt tiles (`#D9A760`), gently stepped limestone ridges (`RoundedBoxGeometry`, `segments: 2`), and recessed turquoise forest streams (`#1CA3C4`) crossed by 4–5 plank rounded cedar bridges (`#9E6240`).
- **Natural Forest Framing:** Surround the outer perimeter of the walkable space with a lush, layered border of instanced **soft-cuboid trees** (2–3 asymmetrically stacked
