# WOVEN — Live 3D Lobby, Level 0 Opening & Cinematics Standard

## 1. Hard Bans (Never Violate)

- **No SaaS Lobby:** Never boot into a flat dark-grey dashboard screen or modal box.
- **No Floating Sky Islands or Void Drops:** Level 0 and all subsequent levels take place on grounded forest terrain with natural treeline boundaries—never floating sky islands.
- **No 3D Puppet Cutscenes:** Never animate stiff walking 3D primitives or literal text monitors (`"I AM ALIVE NOW"`).
- **No Abstract Screensaver Before Gameplay:** Do not lecture the player with wireframe slides before they play. Start in-world.
- **No Cartoon Canvas2D Landscapes:** Never draw green ovals or grey trapezoid islands in 2D Canvas.

## 2. Live 3D Lobby & Seamless Transition (`src/ui/LobbyUI.js`)

1. **Panoramic Forest Hillside Vista:** Boot directly into **Level 0 (`00_awakening_ridge`)** rendered fullscreen in live 3D. Camera holds a wide panoramic angle on a sunlit forest hillside showing the Iconic Hero resting by an overgrown stone arch in the foreground, surrounded by soft cuboid-and-cone woods, a winding stream, and distant valley ruins in soft warm mist (with the cerulean-to-cream sky visible naturally above the treeline).
2. **Minimal Title Overlay:** Float only the clean **`WOVEN`** title and translucent `Play` / `Continue` buttons over the open upper frame.
3. **Party Selection Drawer:** Clicking `Play` slides in a minimal glassmorphic choice (`Play Solo` vs. `Form a Party 2–5` via PeerJS). Joining friends physically spawn into the forest clearing in real time wearing distinct cloak accent colors.
4. **Zero-Cut Camera Dive:** Clicking `Begin Journey` fades the UI out and smoothly `lerp`s the camera from the panoramic hillside vista down into the locked 45° isometric gameplay angle—triggering `GAMEPLAY_STARTED` on `EventBus` upon completion.

## 3. Level 0 In-World Storytelling (`00_prologue/00_awakening_ridge`)

Teach the premise and core controls in 2–3 minutes inside a **sunlit forest clearing and ridge trail** through environmental landmarks, brief bottom captions (`1–2 lines`, auto-fading), and diegetic prompts:

1. **Awakening (Movement):** Hero wakes in a quiet forest glade beside an open Stasis Pod (near two intact cylindrical glass Stasis Pods holding sleeping humans). Caption: _"Ten years of quiet. The world healed while humanity slept... yet you have woken."_ Diegetic `[W A S D]` fades on move.
2. **Forest Creek Crossing (Jump):** A weathered, broken cedar plank bridge spanning a recessed turquoise forest stream with a `[Space] Jump` hint and landing dust puff.
3. **The Bond (Tether):** Further along the wooded trail, Echo (the cyan cuboid fox-wisp) emerges from a stone forest arch and weaves the Psychic Tether (or co-op tether ignites). Caption: _"A rare Resonance binds your mind to the living grid."_
4. **Mercy Over Force (Mind Pulse):** Free a static-collared forest deer/fox blocking the woodland path (`[Click] Mind Pulse`), then peacefully power down a patrolling Sentry Bot. Caption: _"Do not destroy. Sever the static, and set them free."_
5. **First Symmetry Gate + Optional Lore Tablet:** Stand on carved Symmetry Medallions with Echo/friends to open the stone gate leading deeper into the woods toward Region 1 (`01_europe/01_sunlit_plaza`). Include one tucked-away Stone Lore Tablet (`[E] Read`) near a coral-blossom tree at the forest edge.

## 4. Major Story Cinematics (`src/ui/CinematicPlayer.js`)

Reserved strictly for **Mid-Game Vaelen Reveal (Region 3/4)**, **Act IV Betrayal (Region 7, Level 10)**, and **Act V Epilogue (After Level 75)**:

- Fullscreen DPR-scaled Canvas2D using a sleek **holographic wireframe & luminous constellation** aesthetic over deep indigo (`#0B101B` → `#162238`) with synchronized Web Audio pads (`EventBus` → `SoundSynth.js`), `[Space/Click] Continue`, and `[Esc] Skip`.
- Lock gameplay input and pause `GameLoop` while playing; broadcast `{ type: 'PLAY_CINEMATIC' / 'SKIP_CINEMATIC' }` over PeerJS `{ reliable: true }` in co-op.

## 5. Boss & Character Dialogue (`src/ui/DialogueOverlay.js`)

- Reserved strictly for **Overlord Bosses, Vaelen, and The Canopy**.
- Minimalist dark glassmorphic bottom panel with a `64×64` animated procedural geometric sigil portrait and soft syllable chimes (`SoundSynth.playVoiceTick`).
