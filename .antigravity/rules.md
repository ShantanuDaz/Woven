# WOVEN — Antigravity Workspace Rules

Before creating, editing, or refactoring any code in `src/`, read and obey:

1. `.antigravity/ENGINEERING_ARCHITECTURE.md` (Folder layout, data-driven levels, 60fps performance, PeerJS)
2. `.antigravity/COLOR_SYSTEM.md` (60-30-10 multi-color Tunic palette, regional overrides, lighting)
3. `.antigravity/ART_AND_LANDSCAPE.md` (Soft basic geometric shapes, low-angle warm sun, decluttered negative space)
4. `.antigravity/CHARACTER_AND_ENTITIES.md` (Soft-geometric Hero, 1–5 co-op accents, Echo, wildlife, bots, bosses)
5. `.antigravity/CUTSCENES_AND_CINEMATICS.md` (Live 3D Lobby, Level 0 in-world opening, major story cinematics)

## Hard Bans (Never Violate)

- **No monolithic files:** Keep modules under ~300 lines. Split systems cleanly.
- **No per-frame allocations:** Never call `new THREE.Vector3/Matrix4/Quaternion/Color()` or recreate `TubeGeometry` inside `update(dt)`.
- **No jagged low-poly noise or visual clutter:** Never use spiky icosahedrons, dense carpets of grass spikes, or scattered pebble noise. Build strictly with **clean, soft basic shapes** (`RoundedBoxGeometry` with `segments: 2`, smooth `ConeGeometry`, `CylinderGeometry`, `CapsuleGeometry`, `SphereGeometry`) and generous negative space.
- **No flat overhead lighting or grey voids:** Always use a low-angle warm diagonal `DirectionalLight` casting long soft shadows, a warm-cool `HemisphereLight` for soft clay bounce light, and a visible cerulean-to-cream sky gradient backdrop.
- **No heavy transmission passes:** Never set `transmission > 0` on glass/Stasis Pods (use lightweight alpha transparency `opacity: 0.35, depthWrite: false`).
- **No SaaS lobby or 3D puppet cutscenes:** Boot directly into the live 3D Level 0 hilltop vista.
- **No hardcoded DOM in gameplay:** Gameplay emits events via `EventBus`; only `src/ui/` touches the DOM.
- **No lethal combat:** Mind pulses power down bots peacefully and shatter static collars to free wildlife.
