# Intro reference board — arcade opener + 3 game covers

Scope: intro only. Dark room → 3D arcade cabinet lit only by its CRT → select screen with 3 original 8-bit covers (racing / auto-battler / chess) → camera dives into the screen → full-screen jump into that game.

Fidelity rule: match each source's **style exactly** (palette rules, resolution, grid, lighting, motion timing). Art is **original** — no Riot / chess.com / Nintendo / HAL logos, sprites, piece sets, champions, or cover compositions. Your #68 car, your board, your units.

Confidence tags: **[measured]** sampled by us from real frames · **[sourced]** from a doc/wiki/dev blog · **[3rd-party]** unofficial spec · **[est]** estimate, must verify.

---

## 0. Shared 8-bit spec (applies to all 3 covers)

| Rule | Value |
|---|---|
| Canvas | 256×240, ~224 visible lines NTSC (8 hidden top/bottom) [sourced] |
| Pixel aspect | 8:7 (display 256px wide as ~292) [sourced] |
| Tiles | 8×8; BG palette chosen per 16×16 area [sourced] |
| BG palettes | 4 subpalettes × 3 colors + 1 shared backdrop [sourced] |
| Sprite palettes | 4 × (3 colors + transparent); 8×8 or 8×16; max 64 sprites, 8 per scanline [sourced] |
| Max colors on screen | 25 [sourced] |
| Palette | NES 2C02 (Lospec values below). Never use `$0D` [sourced] |
| Upscale | integer only, `image-rendering: pixelated`, `NearestFilter` [sourced] |

NES palette (Lospec / FCEUX-style), rows `$0x`–`$3x`:

```
$00 7C7C7C  $01 0000FC  $02 0000BC  $03 4428BC  $04 940084  $05 A80020  $06 A81000  $07 881400  $08 503000  $09 007800  $0A 006800  $0B 005800  $0C 004058
$10 BCBCBC  $11 0078F8  $12 0058F8  $13 6844FC  $14 D800CC  $15 E40058  $16 F83800  $17 E45C10  $18 AC7C00  $19 00B800  $1A 00A800  $1B 00A844  $1C 008888
$20 F8F8F8  $21 3CBCFC  $22 6888FC  $23 9878F8  $24 F878F8  $25 F85898  $26 F87858  $27 FCA044  $28 F8B800  $29 B8F818  $2A 58D854  $2B 58F898  $2C 00E8D8  $2D 787878
$30 FCFCFC  $31 A4E4FC  $32 B8B8F8  $33 D8B8F8  $34 F8B8F8  $35 F8A4C0  $36 F0D0B0  $37 FCE0A8  $38 F8D878  $39 D8F878  $3A B8F8B8  $3B B8F8D8  $3C 00FCFC  $3D F8D8F8
```

Your #68 livery fits one sprite subpalette exactly: transparent + `$03 4428BC` + `$30 FCFCFC` + `$28 F8B800` (shade/highlight alts `$13 6844FC`, `$23 9878F8`, `$18 AC7C00`, `$38 F8D878`) [sourced].

---

## 1. Racing cover — F-1 Race (Famicom 1984) look

### Measured from your video (youtube KAjadVqrYv4, Famiclone "Pegasus" capture, 640×480) [measured]

Frame layout at t=30s (percent of height):

| Band | y range | Content |
|---|---|---|
| HUD | ~3–17% | black panel: speed `393 km/h`, `LOW/HI` gear, `TIME`, `SCORE`, track minimap (white outline on black, right) |
| Sky | to ~40% | flat sky + white pixel clouds, gray overpass/bridge at horizon |
| Mountains | ~40–44% | teal ridge silhouette |
| Horizon | ~44% (≈ NES line 106) | hard cut to grass |
| Ground | 44–97% | green grass, gray road converging to center, white dashed center line, **blue** road edges (not red/white) |
| Roadside | — | red/white striped marker poles |

Dominant colors (screen share) → nearest NES index:

| Element | Measured | Share | Nearest NES |
|---|---|---|---|
| Sky | `#58A8F8` | 24% | `$21 3CBCFC` |
| Grass | `#68D838` | 22% | `$2A 58D854` |
| Road | `#A89898` | 16% | `$10 BCBCBC` / `$00 7C7C7C` (clone palette skews warm) |
| HUD / outlines | `#080808` | 9% | `$0F 000000` |
| Mountains | `#3888A8` | 2–3% | `$1C 008888` |
| Road edge | `#2818C8` | 1–2% | `$03 4428BC` / `$02 0000BC` |
| Title orange | `#F85808` | 8% of title | `$16 F83800` |

Title screen: black field, giant blocky orange 2-line logo, checkered flags flanking top, white menu `SKILL LEVEL 1/2/3` with `✱` cursor, `TOP- 10000` in blue below.
Caveat: YouTube compression + clone palette shift colors a few steps — final art snaps to true NES indices.

### Technique [sourced]
- Raster road (Lou's Pseudo 3D): per-row Z `Z = Y_world / (Y_screen − H/2)`; stripes via texture counter that wraps.
- Segment road (Jake Gordon): segmentLength 200, **rumbleLength 3** (flip every 3 segments, 1 strobes), 3 lanes, cameraHeight 1000, drawDistance 300, FOV 100, roadWidth 2000.
- Curves = accumulate `dx += ddx` per line; road center shifts, car stays; horizon scrolls opposite.
- Rear-view car: 3 frames L/straight/R (+ uphill variants). Billboard sprites scale `1/Z`, drawn back-to-front.
- 2–3 parallax layers (sky, ridge, skyline).

### Cover conventions
- 80s box art = airbrushed painting, car larger than life, low 3/4 angle, speed streaks, checkered flag, chrome logo; usually not the real game [sourced/est].
- 8-bit title screen = tile-built blocky logo on flat backdrop + `PUSH START` + © line [sourced].
- **Our cover**: NES title-screen style, #68 car rear-view sprite in livery subpalette, blue-edge road, our own logo.

---

## 2. Auto-battler cover — TFT look translated to 8-bit

TFT is not 8-bit; the job is TFT's genre language under NES rules.

### Measured from your recordings [measured]

Sources: `Recording 2026-12-14 074030.mp4` (forest island arena, shop/roll/buy, carousel), `Recording 2026-12-14 074550.mp4` (**target arena: frozen void-crystal**), plus your hex-layout screenshot. Reference stills (local only, gitignored): `references/intro/_frames/`.

**Target arena: frozen void-crystal** (clean plate = per-pixel median of 85 frames with units removed: `_frames/tft-crystal-arena-plate.png`)

| Layer | Measured | Notes |
|---|---|---|
| Floor stone, median | `#484AA9` | entire scene graded blue-indigo; hue ≈ 239° |
| Floor tile light / mid | `#4345AD` / `#373E97` | flagstones with darker grout |
| Highlight ceiling | `#6863CF` (7%) | lavender, never white |
| Midtones (k-means top 4, 61%) | `#4D51B4` `#4142A6` `#3D3F82` `#32366D` | |
| Shadows | `#282A56` `#22223E` `#15162A` | deep navy, never black |
| Snow | `#525FBA`–`#485AC4` | snow is blue, not white |
| Void crystals (purple) | `#440A73` `#32137C` `#23175A` | deep violet, emissive edges |
| Interest crystals (cyan) | `#12D3F4` core | 5 tall shards on left ledge replace gold domes; strongest emissive |
| Center rune decal | `#452EA2` edge → `#4B479B` | purple glow ring with angular glyphs, darkens floor ~15% |
| Braziers (top corners) | `#B22029` | only warm accent in scene |
| Banner (right) | `#271262` | |
| Gothic pillars, rock | `#23263C`, `#161A2D` | silhouettes, cool-lit |

Lighting read:
- Floor brightness (out of 255) on a 6×8 grid ranges only **63–96**. Light is broad and soft, with no spotlight hotspot. The right edge is slightly brighter (≈91–96 vs 79–86 on the left), so the key light is weak and comes from the right.
- The center is darker (63–69) where the rune decal sits.
- Color does the work, not contrast: a monochrome indigo grade plus 3 emissive accents (cyan crystals, violet crystals, red braziers). Bloom sits only on the emissives.

**Camera and board geometry**

| Item | Measured |
|---|---|
| Viewport | 16:9 (2876×1613 and 2876×1620 captures) |
| Player half | 4 rows × 7 **pointy-top** hexes; rows offset by half a hex |
| Back-row hex | ~6.4% of screen width (~185 px at 2876 wide); h/w on screen **0.78–0.81** (natural 1.155) |
| Camera elevation | ≈ **45–48°** above the board plane (from hex foreshortening and row pitch) |
| Perspective | horizontal hex pitch grows ~9% from front row to back row (175 → 192 px in the screenshot); board top edge ≈ 0.68× bottom-edge width |
| Board vertical span | far border y≈10–11% → back row hex centers y≈61.5% → bench y≈70–75% |
| Bench | 9 rounded-rect slots on a stone ledge below the back row, spanning x≈20–79% |
| Hex outline (drag state) | translucent teal stroke, ~4–6 px, lit faintly |
| Selected hex | cream-white stroke with soft outer glow |
| Interest markers | left ledge, stacked bottom-to-top |
| Other players' units | visible on the right-side stair ledge |

**HUD layout (% of viewport)**
- **Top center:** stage tracker (`4-3`, round icons, timer) at y≈0–3%, x≈38–62%, with a thin cyan progress bar under it.
- **Top right:** 3 square icon buttons.
- **Left:** trait tracker as a column of hex badges at x≈1–12%, y≈23–50%. Each badge shows a count, the trait name and breakpoints `2 > 4 > 6`; inactive traits are gray.
- **Right:** player list. Circular portraits with HP boxes at x≈93–99%, y≈15–75%, sorted by HP, with your own portrait enlarged.
- **Bottom:** shop panel at x≈18–81%, y≈80–100%. Top strip: `Lvl. 7` with an XP bar (`8/60`), shop odds (gray / green / blue / purple / gold %), gold count in the center, streak flame, and a bench-count box at the right.
- **Shop buttons:** Buy XP (`4`) and Reroll (`2`) stacked at the left, with the cards to their right.
- **Shop cards:** 5 cards, each ~10% wide. Full-bleed splash art, traits with icons at bottom-left, name on a cost-colored bar, cost with a coin icon at bottom-right, and a cost gem at the top center.

**Shop card cost bars [measured]:** 1 slate `#172632` · 2 green `#15442B` · 3 indigo `#1C2E52` · 4 magenta `#600052` · 5 gold `#8A5417` (bright edge `#A47023`).
**Shop odds dot colors:** green `#3EFF34`, purple `#B805E5`, gold `#EF9631` (gray and blue samples were contaminated by the text).
**HP bar (ally):** `#21C425`.

**Motion [measured, 30 fps]**
- **Reroll:** all 5 cards swap in **one frame** (≤33 ms), with no slide or stagger. Rerolls ran 0.9–1.6 s apart (player pace).
- **Buy:** on hover the card lifts slightly. On click it pops up ~20% of its height and fades over **~100–200 ms**, leaving the dark empty slot (a faint helmet icon on `#0C1C1A`-ish).
- **Sell:** drag a unit, and the shop panel is replaced by a dark panel reading `Sell for Ng`. Drop it there to sell.
- **Carousel:** a round arena with radial spoke platforms and a gold center floor. Players' avatars sit in blue glowing rings.

**Trait badge tiers [measured]** (hex badge sampled as fill ring / highlight / icon / dark rim):

| Tier | Example | Fill | Fill highlight | Icon | Rim |
|---|---|---|---|---|---|
| Inactive | Arcanist 1/2 | `#111112` | `#4D4F50` | `#4E4E4E` (gray line icon) | `#151A1B` |
| Bronze | Slayer 3, Trickshot 2 | `#7A5A44` | `#8A6D5A` | `#27130A`–`#493021` | `#120E0E` |
| Silver | Classical 4, Heartsteel 3 | `#88A1A0` | `#B3C4C6` | `#5F6F71` | `#131515` |
| Gold | Rock 7/7 | `#AA9A55` | `#BEAD6F` | `#66582C` | `#0E0A0A` |
| Unique (1/1) | Goth | `#D98457` | `#F0B298` | `#7A3821` | — |
| Prismatic | — | not in either recording | | | |

- **Row layout:** badge hex, then a count box with a dark rounded square and a white number, then the trait name, then breakpoints in small gray type (`2 > 4 > 6`).
- **Inactive rows** are dimmed to ~45% and show the progress as `1 / 2`.
- **Hexagons:** the badge is a pointy-top hex with a ~2 px dark rim; the fill is flat with a slight top-lit gradient.

**Combat text [measured, crystal arena, 15 fps]**

| Type | Color | Bright edge |
|---|---|---|
| Heal / shield | `#6DE97B` | `#83FD96` |
| Physical damage (orange icon) | `#D68D50` | `#E59865` |
| Magic damage | `#5E9BC1`–`#6A98C5` | `#C1A8F0` (lavender rim) |
| True damage | `#F0F0FF` | `#F9FCFF` |

Damage number motion:
1. The number pops in at **~1.7–1.9×** its final size (measured by glyph area).
2. It settles to rest size within **2 frames (~130 ms)**.
3. It drifts slowly upward.
4. It holds ~0.5–0.8 s, then fades.

Several numbers on one unit stack vertically, newest on top. Heavy-hit numbers are bigger and gold-orange.

**Effect bursts [measured, 10 fps sheets]**
- **Gold pickup** (coins to tactician), ~1.1 s total:
  1. The coin pile glides to the tactician (~0.4 s).
  2. 4–6 vertical yellow light pillars shoot up (~0.2 s).
  3. A rising sparkle and coin burst fades out (~0.4 s).
- **Unit drop / trait activation:**
  1. The hex grid shows while dragging.
  2. On drop, a white-hot starburst (~1 frame peak) hits.
  3. Dark red shockwave rings expand over ~0.3 s, then fade by ~0.6 s.
- **Star-up (3 copies merging): not present in either recording.** Needs a clip if the exact timing matters.

Earlier estimated values below are superseded wherever they conflict with the measurements above.

### Board & arena
- Board 8×7 pointy-top hexes (two 4×7 halves), staggered rows [sourced].
- Fixed 3/4 top-down camera ~50° [est]; pixel translation: 2:1 dimetric, hex ~32×16 px.
- Floating-island arena, themed diorama around it, warm key light on board, darker rim, glowing interactables [sourced].
- 9-slot bench along near edge; interest coin stacks beside it (1 per 10 gold) [sourced].
- HUD: shop strip of 5 cards at bottom, traits list left, players + HP right, stage tracker top [sourced].

### Read-at-a-glance cues
- 1–3 star pips above HP bar (bronze → silver → gold) [sourced]
- HP bar green (ally) / red (enemy), thin blue mana bar under it [sourced]
- Cost tiers on card borders: 1 gray `#9AA4AF`, 2 green `#1FAE6B`, 3 blue `#2F80D1`, 4 purple `#B04BD6`, 5 gold `#F2B33D` [est]
  → NES snap: `$00`/`$10`, `$1A`, `$12`, `$13`/`$14`, `$28`
- Trait badge ladder: bronze `#A86B3C`, silver `#B9C3CC`, gold `#E8B64A`, prismatic sweep `#6FE3E1→#E27BE6` [est]; radiant `#EABE3F` [sourced, LoL wiki]
- Loot orbs (gray/blue/gold/prismatic), coin bursts, tactician critter, carousel ring [sourced]

### Key art conventions
- 2–3 hue palette per set, hero units in pyramid with strongest at apex, rim light from glowing backdrop (portal/sun/neon), logo centered lower third, heavy particles [sourced].

### Motion
- Orb pop ~150 ms squash → bounce → coin burst; star-up = 3 copies converge + ~100 ms white flash [est].
- Round transitions = vortex portal, not camera spin [sourced].

### Pixel references (look only)
- itch.io pixel auto-battlers: hex-hack, auto-pixel-clash, merge-n-malice, tag search `autobattler + pixel-art`. Common simplification: flat 1–2 tone tiles, 16–24 px chibi units, 1 px dark outline, stars/HP as solid pixel blocks.

---

## 3. Chess cover — chess.com look translated to 8-bit

### Measured from your screen recording (chess.com Game Review, 1342×1260 @ 30 fps, 70 s) [measured]

Setup seen: Game Review, board flipped (you as Black), thin eval bar at left (white fill top, `#3A3834` bottom, score in small black/white text: `0.3`, `8.2`, `M1`), rank digits top-left of each square and file letters bottom-right, both in muted rust. Your theme is **not** default green: a grainy **concrete-gray / sand-orange** textured board, with flat pieces that have a heavy contrasting outline (white pieces = off-white fill + gray outline; black pieces = mid-gray fill + light outline).

Board (median of all squares across 9 frames; texture means real values wander):

| Element | Measured | Spread |
|---|---|---|
| Gray square | `#A4A4A4` | `#9D9D9D`–`#A7A7A7` |
| Orange square | `#AA8B6D` | `#9F8160`–`#AE793C` (grainy, orange speckle on gray) |
| Coordinate labels | `#9E7F62` (on gray) / `#B18657` (on orange) | — |
| Eval bar | white top, `#3A3834` bottom | — |

Overlays (translucent, so color depends on the square underneath):

| Overlay | On gray | On orange | Meaning |
|---|---|---|---|
| Green move highlight | `#94B278`–`#98B57C` | `#96A65E`–`#A39C59` | from/to of a reviewed move |
| Peach highlight | `#B8A28C`–`#CFA181` | `#BB8F69` | book move from/to |
| Red square | `#D16864` | — | piece left hanging / threat |
| Amber arrow | `#D5AE34`–`#D8AA3C` | `#DAA02C` | engine best line |
| Cyan arrow | `#6EBAD5` (core) → `#99ADB3` (thin/tip) | — | opponent's threat |

Classification badges (a circle at the **top-right corner** of the destination square, overlapping the square's edge, with a white glyph):

| Badge | Glyph | Ring color |
|---|---|---|
| Best | ★ | `#8BC35C` |
| Excellent | 👍 | `#83C24C`–`#87C14D` |
| Good | ✓ | ~`#97C17A` (sample mixed with the glyph) |
| Mistake | ? | `#F6A15B` |
| Book | 📖 | peach/salmon ring, white book glyph |

Motion (from frame differences between consecutive frames, 30 fps so ±33 ms):
- Piece moves take **4–6 frames = 133–200 ms**, mostly ~150–167 ms. The two independent sources agree.
- Velocity profile is front-loaded: peak speed in frame 1, then it decays (e.g. 2.0 → 1.7 → 1.3 → 0.7 → 0.6). That's a hard **ease-out**, consistent with `cubic-bezier(0.2,0,0,1)` at ~160 ms.
- Highlights, arrows and badges pop in instantly with the move, with no fade we could detect at 30 fps.
- You stepped through moves every ~0.4–0.6 s; the animation never lagged behind the input.

Still not captured: sound timing (the recording has audio; it can be measured on request), the game-start theme showcase, and the win confetti.

### Our board texture — your theme, recolored gray/purple [built]

Generator: `scripts/gen-board-texture.py` (+ measured spectra in `scripts/board-texture-psd.json`). It is procedural and contains no chess.com pixels. It matches the statistics of your board:

| Metric | Your board | Our clone (orange, validation) |
|---|---|---|
| Gray square mean | `#A2A2A1` | `#A2A2A1` |
| Grain luminance std | 9.03 | 8.81 |
| Specks per 100×100 px / pixel fraction | 42.7 / 1.03% | 39.9 / 0.92% |
| Grain spectrum (rel. power at 8/16/32/64 cycles) | 0.50 / 0.32 / 0.16 / 0.031 | 0.45 / 0.31 / 0.16 / 0.025 |
| Pigment coverage mean (p10/p50/p90) | 0.53 (0.31/0.52/0.78) | 0.53 (0.27/0.53/0.81) |
| Pigment edge build-up (0→60 px in) | 0.61 → 0.51 | 0.61 → 0.50 |
| Per-square coverage spread | 0.088 | 0.090 |
| Residual grain over pigment | 6.9 | 6.85 |

Purple swap keeps the orange pigment's exact OKLCH lightness and chroma (L 0.634, C 0.109) and rotates only the hue.

**Chosen: h290 blue-violet, pigment `#8A7EC8`** (oklch 0.634 0.109 290). The other hues tried were h305 `#9A79BF` and h320 `#A774B3`.

Board: `references/intro/chess-texture/board-purple.png`, with `board-orange.png` kept as the validation clone. The side-by-side comparison is in `_frames/compare-v3*.png`.
Regenerate with `python scripts/gen-board-texture.py --out <dir> --hues 290`.

### Third-party / estimated values (default theme, not your theme)

chess.com publishes no exact hex values or timings. Where the measurements above disagree with these, the measurements win.

### Colors
| Element | Value | Tag |
|---|---|---|
| Light / dark square | `#EBECD0` / `#779556` (folk `#EEEED2/#769656` unconfirmed) | 3rd-party |
| UI bg / deeper / surface | `#312E2B` / `#262421` / `#3B3937` | 3rd-party |
| Brand green (+hover, depth, focus) | `#81B64C` (`#5D9948`, `#45753C`, `#B2E068`) | 3rd-party |
| Gold / danger | `#F7C631` / `#FA412D` | 3rd-party |
| Selected square | `rgba(255,255,0,.5)` | 3rd-party |
| Last move | yellow wash (`#F5F682` in clones) | est |
| Legal-move dot / capture ring | ~black 10–15% alpha, ⅓ square / hollow ring | est |
| Check | red radial behind king | est |
| Review arrows | green better, red threat, orange idea, blue opponent plan | sourced |

Game Review badges: Brilliant `!!` teal ~`#1BACA6`, Great `!` ~`#5C8BB0`, Best ★ dark green, Excellent 👍 green, Good ✓ light green, Book brown, Inaccuracy `?!` yellow, Mistake `?` orange, Miss ✕, Blunder `??` red [sourced names / est colors].

### Motion
- Piece slide ~160 ms, `cubic-bezier(0.2,0,0,1)` (strong ease-out); scale 80 / 160 / 260 ms; clocks never wait on animation [3rd-party].
- Settings: speed Slow/Medium/Fast; style Natural / Arcade / None. Arcade = extra effects [sourced].
- Board animations: theme showcase at start, result glyph on king's square corner at end, confetti on win [sourced].
- chess.com has a legacy "8-Bit" theme/piece set [sourced] — do not copy it.

### Sound → chiptune mapping [est]
move = 40–60 ms square blip · capture = noise crunch · check = rising 2-note arp · castle = double click · mate = descending fanfare

### Retro refs
- Battle Chess (1988): 35 animated capture fights [sourced].
- Atari Video Chess (1979): "Venetian blind" striped pieces from scanline-alternating sprites [sourced].
- Pixel sets: brosen (CC0, 16×16), JoyTree (CC0), CheckM8 (32×32, Game Boy / 1-bit / wood / metal) — look refs.

### Cover conventions [est]
Low-angle hero king/queen, rim + back light, board receding into fog, armies facing off, slab logo, `PRESS START` blink.
**Our cover**: chess.com-style board language (two-tone squares, last-move wash, quality badge) rendered in NES palette with our own piece sprites.

---

## 4. Arcade cabinet scene (3D, dark room, screen-lit)

### Best examples
1. arioalavi.com — fly into CRT, terminal boots; vanilla three.js r149, FogExp2, HTML mapped to glass via CSS `matrix3d`.
2. henryheffernan.com — the canonical zoom-into-monitor (MIT repo `henryjeff/portfolio-website`).
3. c-na.dev — insert cartridge, 5 live games on CRT via render target, fixed 60 Hz step, adaptive quality (R3F).
4. Infinite Arcade (kody-w) — 8 cabinets, live canvas CRTs, warp overlay on dive.
5. threejscafe.com — 90s arcade café, WebGPU+TSL; "load time biggest fight".

### Lighting recipe
| Piece | Value |
|---|---|
| Ambient | 0, or hemi 0.01–0.03 [est] |
| Tone mapping | AgX, exposure ~0.5, on from day 1 [sourced, McCurdy] |
| Screen | game render target → `emissiveMap`, emissive ≫ 1, `toneMapped=false` [sourced] |
| Bloom | pmndrs: threshold ~1, intensity 1, mipmapBlur, radius 0.85, levels 8 [sourced] |
| Spill | RectAreaLight = glass size, 1 cm in front; color = screen avg every ~6 frames; intensity 3–8 [est] |
| Extras | small RectAreaLight under marquee, red point at coin door, emissive T-molding below bloom threshold |
| Air | FogExp2 0.15–0.3, 200–400 additive dust points in screen cone, baked floor AO [est] |

### CRT
- Game canvas 256×240 → `NearestFilter`, no mipmaps, sRGB.
- Shader: gingerbeardman/webgl-crt-shader (MIT, mobile-tuned). Defaults: scanline 0.15 / count 400, curvature 0.15, vignette 0.3, bloom 0.2 @ 0.5, rgbShift 0 (→0.002), flicker 0.01, brightness 1.1, contrast 1.05, saturation 1.1.
- Phosphor mask: port from libretro crt-lottes ("Fakelottes").
- Same CRT look reused full-screen after the dive so the handoff is seamless.

### Assets
- Textures: Poly Haven, ambientCG (CC0).
- Models: Poly Pizza "Arcade Cabinet" (Chris Ross), "Arcade Machine" (J-Toastie) — CC-BY 3.0. Recommendation: model our own (≈10 boxes + bevel), original side/marquee art, Draco/KTX2 glTF.

### Stack
- Vanilla three.js in one Astro island, dynamic `import()` (≈462 kB vs ≈1,036 kB R3F for comparable example).
- pmndrs `postprocessing`, camera-controls or GSAP for the dive.
- Handoff: camera tween 1.2–1.6 s → full-viewport DOM CRT overlay with `transition:name="crt"` → `navigate()` → destination shares name and morphs.
- Fallbacks: LCP poster still + real `<button>`s always in DOM; load three on "insert coin" / `client:idle`; `@pmndrs/detect-gpu` tiers (0 → 2D, 1 → no bloom DPR 1, 2–3 → full DPR ≤2); reduced-motion → static select + crossfade.

---

## 5. Gaps before "exact"

1. **chess.com**: board, overlays, badges and move timing are now measured from your recording. Still open: sound timing, start/end animations, and which theme you'd use for the cover (your gray/orange or default green).
2. **TFT**: arena, lighting, camera, hex grid, HUD, cost tiers, shop motion, trait badge tiers, combat text and effect bursts are now measured. Still open: the prismatic badge and the star-up merge. Neither appears in your recordings.
3. **F-1 Race**: grab a true-NES (non-clone) capture to confirm road gray + edge blue indices.
4. Decide lighting target: build a bare cabinet scene, compare side-by-side against a reference still, iterate.

## Sources

F-1 / racing: extentofthejam.com/pseudo · jakesgordon.com/writing/javascript-racer-v1-straight · nesdev.org/wiki/PPU_palettes · nesdev.org/wiki/Overscan · nesdev.org/wiki/PPU_sprite_evaluation · lospec.com/palette-list/nintendo-entertainment-system · en.wikipedia.org/wiki/F1_Race · hardcoregaming101.net/rad-racer · panic.com/blog/accolades-amazing-box-art · youtube.com/watch?v=KAjadVqrYv4

TFT: teamfighttactics.leagueoflegends.com dev blogs (story of TFT pt 2, Reckoning arenas, festival, splash art) · wiki.leagueoflegends.com TFT:Arena, TFT:Little_Legend, Module:Color/data · animecorner.me Set 15 interview · itch.io/games/tag-autobattler/tag-pixel-art

Chess: support.chess.com (board animations, piece animations, Game Review arrows, legacy backgrounds) · chess.com blogs (move icons explained, game review types) · webdesignhot.com chess-com design spec (3rd-party) · wikipedia Battle_Chess, Video_Chess, The_Chessmaster · mr-cursor.itch.io/checkm8 · brosen.itch.io/pixel-chess

Arcade: discourse.threejs.org (CRT fly-in room, retro desk, threejs café, CSS3D-in-CRT) · kody-w.github.io infinite-arcade · github.com/henryjeff/portfolio-website · tympanus.net/codrops 2025-10-06, 2026-04-14 · donmccurdy.com/2024/04/27/emission-and-bloom · threejs.org docs RectAreaLight, UnrealBloomPass · react-postprocessing bloom docs · github.com/gingerbeardman/webgl-crt-shader · github.com/unframework/threejs-crt-shader · docs.libretro.com/shader/crt · polyhaven.com/license · docs.ambientcg.com/license · poly.pizza · github.com/pmndrs/detect-gpu · docs.astro.build view-transitions
