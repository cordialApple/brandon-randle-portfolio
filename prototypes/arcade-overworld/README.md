# Arcade intro — overworld variant

Alternative to `prototypes/arcade/` (3D cabinet in dark room). Opens as flat 3/4-oblique pixel RPG overworld, then camera breaks out into real 3D (HD-2D reveal), jevanb-style glide to medium shot, dive into screen, full-screen takeover.

```
npm install
npm run dev        # http://localhost:5175 (strict port)
npx tsc --noEmit
```

Debug hook (console): `__arcade.step(n)` ticks n frames manually (hidden browser panes freeze rAF), `__arcade.skip()`, `__arcade.visited`.

## Variants (`?v=`)

| URL | Behavior |
|---|---|
| `/` or `?v=auto` | default; autopilot tour starts after 4 s without input |
| `?v=tour` | autopilot starts almost immediately (0.8 s) |
| `?v=manual` | no autopilot; walk, click or skip only |

## Story points (real facts only, from `src/content/cases/*.md` + rebuild notes)

Tour order: rock → cyan crystal → sign → brazier → violet crystals → cabinet. A cyan marker floats over each unread point.

| Prop | Line |
|---|---|
| Rock | Recall-Seed: C#/.NET MCP server, 19 tools for career evidence + interview practice |
| Cyan crystal | LSU Formula SAE data lead: two cars, two logger formats, one pipeline into TimescaleDB + Power BI |
| Sign | Name, CS + Math @ LSU, data eng / backend; FRC robotics, reached Worlds; open to Summer 2027 internship |
| Brazier | 84-cell race logs: cell 43 stood out one session before it fell to about 0 V |
| Violet crystals | Peekbar: traced tab switching with ETW, rebuilt path in C++, median 539 ms → 95 ms |

Sparkle and second rock = flavor only, not on tour.

## Identity strip + skip

Always visible, sits in letterbox margin: left bar on wide screens, top bar on portrait, top-left overlay if no margin.
LinkedIn · GitHub · Résumé (`/resume/brandon-randle-resume.pdf`, served from repo `public/` via `vite.config.ts` `publicDir`).
"Skip to games ▸" (right bar / under frame) → fast 1.3 s reveal straight to cabinet medium shot.

## Controls

| Where | Keys |
|---|---|
| Overworld | arrows / WASD walk · Z / Enter / Space interact · click prop = walk there + talk · click ground = walk |
| Dialogue | Z / click advance · X / Shift skip typing · ←/→ or click pick choice |
| Medium shot | ←/→ select game · Z / Enter start (dive) · click tile on screen · Esc back to overworld |
| Game page | Esc / X back to cabinet |

`prefers-reduced-motion`: camera glides become cuts; only short fades remain.

## How the flat → 3D trick works

World is real 3D, 1 unit = 1 native pixel (320×240 frame). Ground = XZ plane, objects = upright planes / boxes.
Whole world sits in a group with shear matrix `Y = y − k·(z − 100)`.

- k = 1 + orthographic camera looking down −Z → ground rows and front faces both map 1:1 to screen pixels = exact Undertale-style oblique frame, integer scaled, texel-aligned (`NearestFilter`, frustum snapped to device pixels).
- Reveal (2.4 s ease-in-out): k → 0 (world "tips back" into true proportions) while perspective camera does dolly-zoom from ~0.04° FOV (reads as ortho) to 30°, with yaw/pitch arc so card-thin trees and box cabinet read as layered diorama.
- Medium shot: front of cabinet, mouse parallax orbit, typed pill labels top-left.
- Dive (1.25 s ease-in) until screen overfills viewport → DOM takeover canvas at identical size fades in (0.35 s) → shrinks to game page.

## Files

- `src/main.ts` — renderer, cameras, phase machine, input, pills, takeover
- `src/world.ts` — all pixel art painted procedurally on canvases; ground, cliff, trees, cabinet (boxes), props, collisions, interactables
- `src/sprites.ts` — player sprite sheet (4 dirs × 3 frames) from string art
- `src/font.ts` — original 5×7 proportional bitmap font
- `src/dialogue.ts` — dialogue box, typewriter, choice, WebAudio blip
- `src/nav.ts` — grid BFS pathfinding + string-pulling for click-to-walk and autopilot
- `src/identity.ts` — identity strip, links, skip button, letterbox layout modes
- `src/select.ts` — placeholder select screen (3 covers) + takeover cover art. Swap for `prototypes/arcade/src/screen.ts` once that exists (texture → `world.selectMesh`).

## Originality

All art, sprites, font, layout, text and sounds drawn in code here. Genre conventions only: top-down oblique camera, letterboxed 4:3 frame, black dialogue box with white border + typewriter + `*` line prefix, save-point sparkle. No Undertale characters, places, sprites, font, UI art or music; no Nintendo/Riot/chess.com assets.
