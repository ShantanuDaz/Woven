# WOVEN — Global Color System & Regional Palettes

## 1. Anti-Monochrome & Contrast Standard (60-30-10 Split)

Never let uniform green grass and grey stone dominate the screen. Every sunlit region must balance warm and cool tones:

- **60% Lush Base Terrain:** Sunlit grass/earth with vertical gradient shading (`#68B84E` → `#245943`).
- **30% Warm Earth, Wood & Terracotta:** Break up green with sandy-ochre dirt trails (`#D9A760`), sun-baked terracotta trim/banners (`#C87D55`), sunlit flagstones (`#E8DFD1`), and warm cedar wood bridges (`#9E6240` → `#6B3E26`). Never use plain grey bridges or paths.
- **10% Vibrant Focal Pops:** Multi-color tree canopies, dense wildflower beds, warm brass inlays (`#D4A359`), and deep turquoise-sapphire water (`#1CA3C4`).
- **Lighting Ratio:** `DirectionalLight` sun (`intensity: 2.8`, `#FFF1CC`) >= 4× stronger than `HemisphereLight` (`intensity <= 0.58`, cool-indigo ground fill `#263252`).
- **Fog & Clouds:** Use linear `THREE.Fog(horizonHex, 36, 95)` so the playable island stays crisp. Clouds MUST use unlit warm cream (`#FFFDF7`, `opacity: 0.85`)—never shadow-receiving grey rocks.

## 2. Global Immutable Gameplay Tokens (Never Change Across Levels)

- **Iconic Hero Default (P1 / Face of Woven):** Saffron-Crimson Poncho `#E85D4A`, Golden-Ochre Hem Trim `#F59E0B`, Cream Hood/Tunic `#F5EFE6`, Cyan Resonance Clasp/Lantern `#2EE6D6`.
- **Co-op Cloak Accent Swaps (Players 1–5):**
  - P1 Saffron-Crimson `#E85D4A` | P2 Royal Cobalt `#3B82F6` | P3 Sunlit Marigold `#F59E0B` | P4 Orchid Plum `#A855F7` | P5 Emerald Jade `#10B981`
- **Echo (Solo Companion):** Core `#E0FFFC`, Tail Glow `#2EE6D6`
- **Corrupted Static:** Violet Collar `#9333EA`, Bot Scanner Crimson `#F43F5E`
- **Severed / Freed / Objectives:** Calm Teal `#14B8A6`, Freed Spark `#FDE047`, Active Plate `#38BDF8`, Key Gold `#FBBF24`

## 3. Multi-Color Foliage Tokens (Prologue & Region 01 Default)

Mix all 4 canopy palettes across every island—never spawn monochrome green forests:

- **Deep Teal Pine:** `#266867` → `#449689`
- **Golden-Amber Oak:** `#D98A2B` → `#F2C14E`
- **Coral Blossom Tree:** `#D96B78` → `#F7A8B0`
- **Sunlit Meadow Bush:** `#6BBF4E` → `#9BE068`
- **Wildflowers:** Buttercup `#FDE047`, Coral `#FB7185`, Lavender `#C084FC`

## 4. Regional Biome Palettes (`region.config.js` Overrides)

Loaded dynamically via `MaterialLibrary.applyRegionPalette(palette)`:

| Region                       | Ground (Top → Base)   | Stone (Top → Underside) | Water     | Sky (Zenith → Horizon) | Sun / Shadow Fill     |
| :--------------------------- | :-------------------- | :---------------------- | :-------- | :--------------------- | :-------------------- |
| **00/01. Prologue & Europe** | `#68B84E` → `#245943` | `#F2ECE1` → `#49546E`   | `#1CA3C4` | `#6FB8E6` → `#F2EBD9`  | `#FFF1CC` / `#263252` |
| **02. Asia (Terrace)**       | `#52A858` → `#1E4D40` | `#E8DFD5` → `#4A4359`   | `#2AA89B` | `#5E9ED6` → `#F7D4C6`  | `#FFE4C4` / `#32294A` |
| **03. Africa (Savanna)**     | `#C9A449` → `#7A5329` | `#E6C9A2` → `#5E3A34`   | `#2B9EB3` | `#3B8AC4` → `#F7CF92`  | `#FFE2A8` / `#422838` |
| **04. South America**        | `#38A352` → `#14453B` | `#C7C4B5` → `#2D454A`   | `#1EC2A6` | `#2D8C9E` → `#C7EDD8`  | `#E8FFD4` / `#193842` |
| **05. North America**        | `#D9783B` → `#7A3528` | `#DED7CE` → `#454254`   | `#3B82A6` | `#4A7CB8` → `#F2C6A0`  | `#FFD9B3` / `#2E2845` |
| **06. Oceania (Atoll)**      | `#76C45A` → `#2A6E58` | `#F5EFE6` → `#4C6478`   | `#18C9D9` | `#38A8E0` → `#D4F3FA`  | `#FFF7D6` / `#224361` |
| **07. Antarctica**           | `#DDF2FA` → `#6B9EC2` | `#EFF7FC` → `#344B6E`   | `#38D9E8` | `#254A80` → `#B3E0F2`  | `#E6F7FF` / `#1A2B4F` |
| **08. Act V (Finale)**       | `#232036` → `#12101F` | `#36324D` → `#161326`   | `#E11D48` | `#120E1F` → `#3B1836`  | `#7EF9E5` / `#1C122B` |
