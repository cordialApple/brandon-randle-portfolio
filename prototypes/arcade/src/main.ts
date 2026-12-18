import * as THREE from "three";
import { loadBaked } from "./baked";
import { createCabinet } from "./cabinet";
import { createScreenSystem, GAME_TITLE, LAUNCH_MS } from "./screen";
import { GAMES, NES_H, NES_W, TOUCH, WALL_Z, type GameId } from "./contracts";
import { createEnvironment } from "./environment";
import { createBrickWall, type LinkBrick } from "./brickwall";
import { createCoinShower } from "./coins";
import { createGlowFloor } from "./glowfloor";

type Shot = "establish" | "front" | "dive" | "jackpot";
type Phase = "establish" | "gliding" | "attract" | "select" | "launching" | "diving" | "inside" | "returning" | "jackpot";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const app = document.getElementById("app")!;
const takeover = document.getElementById("takeover")!;

function makeRenderer(): THREE.WebGLRenderer {
  try {
    return new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false, depth: true });
  } catch (error) {
    document.documentElement.classList.add("plain");
    throw error;
  }
}

// hand the main thread back between heavy build steps, so the page stays responsive while it loads
const breathe = () => new Promise<void>((done) => setTimeout(done));

const baking = loadBaked();
// let the poster reach the screen before any heavy work starts
await new Promise<void>((done) => {
  requestAnimationFrame(() => setTimeout(done));
  setTimeout(done, 500);
});

const renderer = makeRenderer();
renderer.setSize(innerWidth, innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 60);

const baked = await baking;
const cabinet = createCabinet();
scene.add(cabinet.group);
await breathe();
const screen = createScreenSystem();
cabinet.screen.material = screen.material;
const env = createEnvironment(renderer, scene, camera, cabinet, baked.reflections);
await breathe();
const wall = createBrickWall(renderer, baked.galaxy);
scene.add(wall.group);
await breathe();
const coins = createCoinShower(scene);
const glowFloor = createGlowFloor(renderer, reducedMotion, baked.galaxy);
scene.add(glowFloor.group);

cabinet.group.updateMatrixWorld(true);
const screenCenter = new THREE.Vector3();
const screenNormal = new THREE.Vector3();
const screenUp = new THREE.Vector3();
cabinet.screen.getWorldPosition(screenCenter);
const screenQuat = cabinet.screen.getWorldQuaternion(new THREE.Quaternion());
screenNormal.set(0, 0, 1).applyQuaternion(screenQuat);
screenUp.set(0, 1, 0).applyQuaternion(screenQuat);

interface Pose { pos: THREE.Vector3; look: THREE.Vector3; up: THREE.Vector3 }

const TALL_ASPECT = 1;
const COMPACT_BELOW = 500;
const WALL_HALF_SPAN = 2.05;
const FRONT_REACH = 1.9;
const isTall = () => camera.aspect < TALL_ASPECT;

// The opening view changes in steps, not continuously, so each loading still in index.html lines up with the
// first live frame. Keep the thresholds equal to the <source> media queries there, then rerun scripts/bake.mjs.
function openingDistance(): number {
  if (camera.aspect >= 1.55) return 1;
  if (camera.aspect >= 1.25) return 1.3;
  return 1.62;
}
const PHONE_ASPECTS = [0.55, 0.5, 0.45];
const layoutAspect = () => (camera.aspect >= 0.63 ? camera.aspect : (PHONE_ASPECTS.find((a) => camera.aspect >= a) ?? camera.aspect));

const wallHalfView = () => {
  const { pos } = pose("front");
  return (pos.z - WALL_Z) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * layoutAspect();
};
const wantsCompactWall = (tall: boolean) => tall || innerHeight < COMPACT_BELOW;

function frontDistance(look: THREE.Vector3): number {
  const a = camera.aspect;
  const legacy = THREE.MathUtils.clamp(1.75 / a, 1.09, 2);
  if (a >= 1.5) return legacy;
  const wallDist = WALL_HALF_SPAN / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * a);
  const fit = (wallDist - (look.z - WALL_Z)) / (FRONT_REACH * screenNormal.z);
  return Math.max(legacy, THREE.MathUtils.lerp(fit, legacy, THREE.MathUtils.smoothstep(a, 1.3, 1.5)));
}

function diveDistance(): number {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const t = Math.tan(vfov / 2);
  const { w, h } = cabinet.screenSize;
  return Math.max(h / 2 / t, w / 2 / (t * camera.aspect)) * 0.86;
}

function upright(pos: THREE.Vector3, look: THREE.Vector3): Pose {
  return { pos, look, up: new THREE.Vector3(0, 1, 0) };
}

function tallPose(shot: Shot): Pose | null {
  if (shot === "establish") return upright(new THREE.Vector3(0.62, 1.9, 5.1), new THREE.Vector3(0.17, 1.45, 0));
  if (shot === "front") return upright(new THREE.Vector3(0, 1.85, 3.5), new THREE.Vector3(0, 1.55, 0));
  if (shot === "jackpot") return upright(new THREE.Vector3(0.45, 1.05, 3.1), new THREE.Vector3(0, 0.6, 0.4));
  return null;
}

function pose(shot: Shot): Pose {
  const tall = isTall() ? tallPose(shot) : null;
  if (tall) return tall;
  if (shot === "establish") {
    const look = new THREE.Vector3(0, 0.95, 0);
    return upright(new THREE.Vector3(1.55, 0.6, 3.9).multiplyScalar(openingDistance()).add(look), look);
  }
  if (shot === "jackpot") return upright(new THREE.Vector3(0.55, 0.95, 2.35), new THREE.Vector3(0, 0.55, 0.4));
  if (shot === "front") {
    const look = screenCenter.clone().addScaledVector(screenUp, -0.075);
    return upright(look.clone().addScaledVector(screenNormal, FRONT_REACH * frontDistance(look)).add(new THREE.Vector3(0, 0.08, 0)), look);
  }
  return {
    pos: screenCenter.clone().addScaledVector(screenNormal, diveDistance()),
    look: screenCenter.clone(),
    up: screenUp.clone(),
  };
}

const cur: Pose = pose("establish");
let from: Pose = pose("establish");
let to: Pose = pose("establish");
let tweenT = 1;
let tweenDur = 1;
let onArrive: (() => void) | null = null;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t: number) => t * t * t;

let easing = ease;
function goTo(shot: Shot, dur: number, done?: () => void, fn = ease) {
  from = { pos: cur.pos.clone(), look: cur.look.clone(), up: cur.up.clone() };
  to = pose(shot);
  tweenT = 0;
  tweenDur = reducedMotion ? 0.001 : dur;
  easing = fn;
  onArrive = done ?? null;
}

const parallax = new THREE.Vector2();
let phase: Phase = "establish";
let power = 0;
let powerTarget = 0;

const style = document.createElement("style");
style.textContent = `
#takeover{opacity:0;transition:opacity .35s}
#takeover.on{display:block;opacity:1}
#takeover::after{content:"";position:fixed;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.18) 0 1px,transparent 1px 3px)}
#takeover canvas{transition:opacity .5s}
#takeover.loaded canvas{opacity:0}
#takeover .stage{position:fixed;inset:0;display:grid;place-content:center;gap:14px;text-align:center;background:#0a0b16;opacity:0;transition:opacity .5s;color:#c9cbe8;font:12px/1.4 ui-monospace,monospace;letter-spacing:.12em}
#takeover.loaded .stage{opacity:1}
#takeover .stage b{font-size:40px;letter-spacing:.06em;color:#fcfcfc}
.games iframe{position:fixed;inset:0;z-index:20;width:100%;height:100%;border:0;background:#0a0b16;opacity:0;visibility:hidden;pointer-events:none;transition:opacity .45s,visibility 0s .45s}
.games iframe.show{opacity:1;visibility:visible;pointer-events:auto;transition:opacity .45s}
#takeover .esc{z-index:1;position:fixed;left:28px;top:28px;padding:5px 10px;background:#15162a;color:#12d3f4;border:1px solid #12d3f4;font:12px/1 ui-monospace,monospace;cursor:pointer}
@media (hover:none) and (pointer:coarse){#takeover .esc{left:calc(env(safe-area-inset-left) + 12px);top:calc(env(safe-area-inset-top) + 12px);min-height:44px;padding:0 16px;font-size:14px}#takeover .stage b{font-size:28px}}
`;
document.head.append(style);

const takeoverCanvas = document.createElement("canvas");
takeoverCanvas.width = NES_W;
takeoverCanvas.height = NES_H;
const back = document.createElement("button");
back.className = "esc";
back.textContent = TOUCH ? "◂ Back to arcade" : "◂ Back to arcade (Esc)";
const stage = document.createElement("div");
stage.className = "stage";
takeover.append(takeoverCanvas, stage, back);

const host = location.hostname || "localhost";
const unified = location.port !== "5174";
const GAME_URL: Record<GameId, string> = import.meta.env.PROD
  ? { racing: "/play/racing/", autobattler: "/play/tactics/", chess: "/play/chess/" }
  : unified
  ? { racing: "../page-racing/1-attract.html", autobattler: "../page-hex/c-traits.html", chess: "../chess-layouts/8-album-scroll.html" }
  : {
      racing: `http://${host}:5182/1-attract.html`,
      autobattler: `http://${host}:5183/c-traits.html`,
      chess: "http://127.0.0.1:5181/prototypes/chess-layouts/8-album-scroll.html",
    };
if (import.meta.env.DEV) for (const a of document.querySelectorAll<HTMLAnchorElement>(".links a[data-game]")) a.href = GAME_URL[a.dataset.game as GameId];
const frames: Partial<Record<GameId, HTMLIFrameElement>> = {};
const games = document.createElement("div");
games.className = "games";
document.body.append(games);
let shown: GameId | null = null;
function reveal() {
  if (!shown) return;
  const f = frames[shown];
  if (!f || !f.classList.contains("ready") || !takeover.classList.contains("loaded")) return;
  f.classList.add("show");
  f.focus();
  f.contentWindow?.focus();
}
const whenIdle = (run: () => void) => ("requestIdleCallback" in window ? requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 300));

function loadGame(g: GameId, loaded?: () => void) {
  if (frames[g]) return loaded?.();
  const f = document.createElement("iframe");
  f.title = GAME_TITLE[g];
  f.allow = "fullscreen";
  f.addEventListener("load", () => {
    f.classList.add("ready");
    reveal();
    loaded?.();
    loaded = undefined;
  });
  f.src = GAME_URL[g];
  games.append(f);
  frames[g] = f;
}

// one at a time while idle; all three at once stalls the arcade right after the coin drops
function preloadGames() {
  const next = GAMES.find((g) => !frames[g]);
  if (next) whenIdle(() => loadGame(next, preloadGames));
}
addEventListener("message", (e) => {
  if (e.data === "arcade:back" && GAMES.some((g) => frames[g]?.contentWindow === e.source)) exitGame();
});

let coinQueued = false;
const RESUME_URL = "/resume/brandon-randle-resume.pdf";

function openResume() {
  window.open(RESUME_URL, "_blank", "noopener");
}

function begin() {
  if (phase !== "establish") return;
  phase = "gliding";
  coinQueued = true;
  goTo("front", 2.2, () => {
    phase = "attract";
    if (coinQueued) insertCoin();
  });
}

function insertCoin() {
  if (phase === "gliding") {
    coinQueued = true;
    return;
  }
  if (phase !== "attract") return;
  screen.setState("select");
  phase = "select";
  if (pendingGame) {
    screen.select(GAMES.indexOf(pendingGame));
    pendingGame = null;
    start();
  } else if (!swept && !reducedMotion) {
    swept = true;
    sweepT = -0.4;
  } else if (!TOUCH) preloadGames();
}

const OVERLOAD = 10;
let heat = 0;
let exits: THREE.Vector3[] = [];
function mash(i?: number) {
  if (i === undefined) cabinet.flashCoin();
  else cabinet.pressButton(i);
  if (phase !== "attract" && phase !== "select") return;
  exits = cabinet.coinExits.map((v) => cabinet.group.localToWorld(v.clone()));
  coins.drop(exits[Math.floor(Math.random() * exits.length)]);
  heat += 1;
  if (heat >= OVERLOAD) overload();
}

let jackpotT = -1;
let jackpotResume: Phase = "select";
let awaitingOk = false;
function overload() {
  jackpotResume = phase;
  phase = "jackpot";
  jackpotT = 0;
  screen.setError(true);
}

function dismissError() {
  if (!awaitingOk) return;
  awaitingOk = false;
  screen.setError(false);
  heat = 0;
  phase = jackpotResume;
}

const JACKPOT_END = 6;
const JACKPOT_CUES: [number, () => void][] = [
  [0.7, () => goTo("jackpot", 1.1)],
  [1.6, () => coins.jackpot(exits, 120)],
  [JACKPOT_END, () => goTo("front", 1.4, () => (awaitingOk = true))],
];

function stepJackpot(dt: number) {
  if (jackpotT < 0) return;
  const prev = jackpotT;
  jackpotT += reducedMotion ? 10 : dt;
  for (const [t, cue] of JACKPOT_CUES) if (prev < t && jackpotT >= t) cue();
  if (jackpotT >= JACKPOT_END) jackpotT = -1;
}

const SWEEP: [string[], number][] = [
  [["overview"], 0.85],
  [["projects"], 0.85],
  [["experience"], 0.85],
  [["seeking", "resume"], 1.3],
];
const sweepSteps: [LinkBrick[], number][] = SWEEP.map(([ids, dur]) => [ids.map((id) => wall.links.find((l) => l.id === id)!), dur]);
let sweepT: number | null = null;
let swept = false;

function stepSweep(dt: number) {
  if (sweepT === null) return;
  sweepT += dt;
  if (sweepT < 0) return;
  let t = sweepT;
  const step = sweepSteps.find(([, dur]) => (t -= dur) < 0);
  if (phase !== "select" || !step) {
    sweepT = null;
    wall.setPulse([]);
    if (phase !== "select") return;
    screen.select(0);
    // loading a game blocks the page for a moment, so it waits for the light show to finish
    if (!TOUCH) preloadGames();
    return;
  }
  const bricks = step[0];
  wall.setPulse(bricks);
  const game = bricks.find((b) => b.action.kind === "game")?.action;
  if (game?.kind === "game" && screen.getSelected() !== game.game) screen.select(GAMES.indexOf(game.game));
}

function move(dir: -1 | 1) {
  if (phase !== "select") return;
  cabinet.setJoystick(dir);
  screen.moveSelection(dir);
  setTimeout(() => cabinet.setJoystick(0), 140);
}

function start() {
  if (phase === "attract" || phase === "gliding") return insertCoin();
  if (phase !== "select") return;
  if (screen.isResumeFocused()) return openResume();
  cabinet.pressButton(0);
  phase = "launching";
  screen.setState("launch");
  setTimeout(() => {
    phase = "diving";
    goTo("dive", 1.35, enterGame, easeIn);
  }, reducedMotion ? 0 : LAUNCH_MS + 50);
}

function enterGame() {
  phase = "inside";
  const ctx = takeoverCanvas.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(screen.canvas, 0, 0);
  const game = screen.getSelected();
  takeover.dataset.game = game;
  stage.innerHTML = `<span>NOW ENTERING</span><b>${GAME_TITLE[game]}</b><span>LOADING…</span>`;
  loadGame(game);
  shown = game;
  if (TOUCH) {
    history.pushState({ arcade: game }, "");
    pushed = true;
  }
  takeover.classList.add("on");
  setTimeout(() => {
    takeover.classList.add("loaded");
    covered = phase === "inside";
    reveal();
  }, 450);
}

let covered = false;
let pushed = false;
addEventListener("popstate", () => {
  pushed = false;
  exitGame();
});

function exitGame() {
  if (phase !== "inside") return;
  if (pushed) {
    pushed = false;
    history.back();
  }
  covered = false;
  takeover.classList.remove("on", "loaded");
  const g = shown;
  const f = g && frames[g];
  if (g && f) {
    f.classList.remove("show");
    setTimeout(() => {
      f.remove();
      delete frames[g];
    }, 500);
  }
  shown = null;
  window.focus();
  phase = "returning";
  screen.setState("select");
  goTo("front", 1.4, () => {
    phase = "select";
    if (!TOUCH) preloadGames();
  });
}

addEventListener("keydown", (e) => {
  if (e.key === "Escape") return exitGame();
  if (phase === "establish") return begin();
  if (e.key === "ArrowLeft") move(-1);
  else if (e.key === "ArrowRight") move(1);
  else if (e.key === "ArrowDown") screen.setResumeFocus(true);
  else if (e.key === "ArrowUp") screen.setResumeFocus(false);
  else if (e.key === "r" || e.key === "R") openResume();
  else if (e.key === "Enter" || e.key === " ") {
    if (awaitingOk) dismissError();
    else start();
  }
});
back.addEventListener("click", exitGame);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const hitUv = new THREE.Vector2();
function aim(x: number, y: number) {
  pointer.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
}

function cabinetCovers(distance: number): boolean {
  return raycaster
    .intersectObject(cabinet.group, true)
    .some((h) => h.distance < distance && !(h.object as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material?.transparent);
}

function brickAt(x: number, y: number): LinkBrick | null {
  aim(x, y);
  const hit = raycaster.intersectObjects(wall.links.map((l) => l.mesh), false)[0];
  return hit && !cabinetCovers(hit.distance) ? wall.hit(hit.object) : null;
}

const FLOOR_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const floorHit = new THREE.Vector3();
function floorAt(x: number, y: number): THREE.Vector3 | null {
  aim(x, y);
  if (!raycaster.ray.intersectPlane(FLOOR_PLANE, floorHit) || !glowFloor.contains(floorHit.x, floorHit.z)) return null;
  return cabinetCovers(raycaster.ray.origin.distanceTo(floorHit)) ? null : floorHit;
}

let floorPointer: { x: number; y: number } | null = null;
function stirFloor() {
  if (!floorPointer) return;
  const at = phase === "inside" ? null : floorAt(floorPointer.x, floorPointer.y);
  floorPointer = null;
  if (at) glowFloor.moveTo(at.x, at.z);
  else glowFloor.leave();
}
renderer.domElement.addEventListener("pointermove", (e) => (floorPointer = { x: e.clientX, y: e.clientY }));
for (const end of ["pointerleave", "pointercancel"] as const) renderer.domElement.addEventListener(end, () => glowFloor.leave());
renderer.domElement.addEventListener("pointerdown", (e) => {
  const at = phase === "inside" ? null : floorAt(e.clientX, e.clientY);
  if (e.pointerType === "touch") glowFloor.leave();
  if (at) glowFloor.splash(at.x, at.z);
});

let pendingGame: GameId | null = null;
function useBrick(brick: LinkBrick) {
  const a = brick.action;
  if (a.kind === "url") {
    if (a.href.startsWith("mailto:")) location.href = a.href;
    else window.open(a.href, "_blank", "noopener");
    return;
  }
  if (phase === "select") {
    screen.select(GAMES.indexOf(a.game));
    return start();
  }
  pendingGame = a.game;
  if (phase === "establish") begin();
  else insertCoin();
}

function partAt(x: number, y: number): string | null {
  aim(x, y);
  const hits = raycaster.intersectObjects([cabinet.coinSlot, cabinet.joystick, ...cabinet.buttons, cabinet.screen], true);
  for (const h of hits) {
    let o: THREE.Object3D | null = h.object;
    while (o) {
      if (o === cabinet.coinSlot) return "coin";
      if (o === cabinet.joystick) return "stick";
      if (o === cabinet.screen) {
        if (h.uv) hitUv.copy(h.uv);
        return "screen";
      }
      const bi = cabinet.buttons.indexOf(o);
      if (bi >= 0) return `button${bi}`;
      o = o.parent;
    }
  }
  return null;
}

renderer.domElement.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  parallax.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
  const brick = phase === "inside" ? null : brickAt(e.clientX, e.clientY);
  wall.setHover(brick);
  if (brick) {
    renderer.domElement.style.cursor = "pointer";
    return;
  }
  renderer.domElement.style.cursor = "default";
  if (awaitingOk) {
    const live = partAt(e.clientX, e.clientY) === "screen" && screen.pick(hitUv) === "ok";
    renderer.domElement.style.cursor = live ? "pointer" : "default";
  } else if (phase === "attract" || phase === "select") {
    const part = partAt(e.clientX, e.clientY);
    const pick = part === "screen" && phase === "select" ? screen.pick(hitUv) : null;
    if (typeof pick === "number") wall.setHover(wall.links.find((l) => l.action.kind === "game" && l.action.game === GAMES[pick]) ?? null);
    else if (pick === "resume") wall.setHover(wall.links.find((l) => l.id === "resume") ?? null);
    const live = part !== null && (part !== "screen" || phase === "attract" || pick !== null);
    renderer.domElement.style.cursor = live ? "pointer" : "default";
  }
});
const TAP_RING: [number, number][] = TOUCH
  ? [[0, 0], [14, 0], [-14, 0], [0, 14], [0, -14], [10, 10], [-10, 10], [10, -10], [-10, -10]]
  : [[0, 0]];
function nearest<T>(x: number, y: number, find: (x: number, y: number) => T | null): T | null {
  for (const [dx, dy] of TAP_RING) {
    const found = find(x + dx, y + dy);
    if (found !== null) return found;
  }
  return null;
}
const screenPickAt = (x: number, y: number) => (partAt(x, y) === "screen" ? screen.pick(hitUv) : null);

function pickOnScreen(hit: ReturnType<typeof screen.pick>) {
  if (hit === "resume") return openResume();
  if (typeof hit !== "number") return;
  screen.select(hit);
  start();
}

let flashTimer = 0;
function flash(brick: LinkBrick) {
  if (!TOUCH) return;
  wall.setHover(brick);
  clearTimeout(flashTimer);
  flashTimer = window.setTimeout(() => wall.setHover(null), 400);
}

renderer.domElement.addEventListener("click", (e) => {
  const { clientX: x, clientY: y } = e;
  const brick = phase === "inside" ? null : nearest(x, y, brickAt);
  if (brick) {
    flash(brick);
    return useBrick(brick);
  }
  if (phase === "establish") return begin();
  if (phase === "jackpot") {
    if (nearest(x, y, screenPickAt) === "ok") dismissError();
    return;
  }
  const pick = phase === "select" ? nearest(x, y, screenPickAt) : null;
  if (pick !== null) return pickOnScreen(pick);
  const part = nearest(x, y, partAt);
  if (part === "coin") {
    if (phase === "attract") insertCoin();
    mash();
  }
  else if (part === "stick") move(x < innerWidth / 2 ? -1 : 1);
  else if (part === "screen" && phase === "select") return;
  else if (part === "button1" || part === "button2") mash(Number(part.slice(6)));
  else if (part?.startsWith("button") || part === "screen") start();
});

let tallLayout: boolean | undefined;
addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  env.resize(innerWidth, innerHeight);
  if (phase === "inside") cur.pos.copy(pose("dive").pos);
  const tall = isTall();
  wall.setCompact(wantsCompactWall(tall));
  wall.setLayout(tall, wallHalfView());
  if (tall === tallLayout) return;
  tallLayout = tall;
  if (phase === "establish" || phase === "attract" || phase === "select") {
    const p = pose(phase === "establish" ? "establish" : "front");
    cur.pos.copy(p.pos);
    cur.look.copy(p.look);
  } else if (phase === "gliding" || phase === "returning") {
    to = pose("front");
  }
});
await env.prepare(glowFloor.resize);
env.resize(innerWidth, innerHeight);
tallLayout = isTall();
wall.setCompact(wantsCompactWall(tallLayout));
wall.setLayout(tallLayout, wallHalfView());
wall.setBreath(TOUCH);

screen.setState("attract");
setTimeout(() => (powerTarget = 1), reducedMotion ? 0 : 350);

const tmpColor = new THREE.Color();
const parallaxOffset = new THREE.Vector3();
const right = new THREE.Vector3();
const forward = new THREE.Vector3();

function tick(dt: number) {
  if (tweenT < 1) {
    tweenT = Math.min(1, tweenT + dt / tweenDur);
    const k = easing(tweenT);
    cur.pos.lerpVectors(from.pos, to.pos, k);
    cur.look.lerpVectors(from.look, to.look, k);
    cur.up.lerpVectors(from.up, to.up, k).normalize();
    if (tweenT === 1 && onArrive) {
      const cb = onArrive;
      onArrive = null;
      cb();
    }
  }

  // the opening holds dead still: any lean or sway there reads as a tilt once the push-in takes over
  const drift = phase === "attract" || phase === "select" ? 0.06 : 0;
  right.crossVectors(cur.up, forward.subVectors(cur.look, cur.pos)).normalize();
  parallaxOffset.lerp(right.multiplyScalar(-parallax.x * drift).addScaledVector(cur.up, -parallax.y * drift * 0.5), 1 - Math.exp(-dt * 3));
  camera.position.copy(cur.pos).add(parallaxOffset);
  camera.up.copy(cur.up);
  camera.lookAt(cur.look);

  power += (powerTarget - power) * (1 - Math.exp(-dt * 2.2));
  screen.setPower(power);
  screen.update(dt);
  cabinet.update(dt);
  wall.update(dt);
  stepJackpot(dt);
  stepSweep(dt);
  coins.update(dt);
  if (phase !== "jackpot") heat = Math.max(0, heat - dt * 0.8);
  screen.setGlitch(phase === "jackpot" ? (awaitingOk ? 0.15 : 0.6) : heat / OVERLOAD);

  stirFloor();
  wall.setPower(power);
  glowFloor.setPower(power);
  glowFloor.update(dt);

  screen.averageColor(tmpColor);
  env.setScreenLight(tmpColor, 5.5 * power);
  env.setMarqueeLight(4 * power);
  env.render(dt, tweenT < 1);
}

let paused = false;
tick(0);
document.documentElement.classList.add("ready");
// motion is stepped by display timestamps, so each frame shows the scene where it will be when it reaches the screen
let lastShown = 0;
let lastFrame = 0;
let skip = false;
let halfRate = false;
const gaps: number[] = [];
const warmUntil = performance.now() + 300;
function frame(now: number) {
  requestAnimationFrame(frame);
  const gap = lastFrame ? now - lastFrame : 0;
  lastFrame = now;
  // a high-refresh screen the GPU cannot keep up with drops frames unevenly; a steady half rate looks smoother
  if (!halfRate && gap && now > warmUntil && gaps.push(gap) >= 30) {
    if (gaps.length > 60) gaps.shift();
    const refresh = Math.min(...gaps);
    halfRate = refresh < 12 && gaps.filter((g) => g > refresh * 1.5).length >= 5;
  }
  if (halfRate && (skip = !skip)) return;
  const dt = lastShown ? Math.min((now - lastShown) / 1000, 0.1) : 0;
  lastShown = now;
  if (!paused && !covered) tick(dt);
}
requestAnimationFrame(frame);

const shot = import.meta.env.DEV ? new URLSearchParams(location.search).get("shot") : null;
if (shot) {
  power = powerTarget = 1;
  if (shot !== "establish") {
    const p = pose("front");
    cur.pos.copy(p.pos);
    cur.look.copy(p.look);
    phase = "attract";
    if (shot !== "front") insertCoin();
    if (shot === "resume") screen.setResumeFocus(true);
  }
} else {
  setTimeout(begin, reducedMotion ? 0 : 800);
}

if (import.meta.env.DEV) {
  Object.assign(window, {
    __arcade: {
      step(seconds: number) {
        for (let t = 0; t < seconds; t += 1 / 30) tick(1 / 30);
        lastShown = performance.now();
      },
      mash,
      bake: () => import("./bake").then((m) => m.bake(renderer)),
      pause(on: boolean) {
        paused = on;
      },
      sweep() {
        sweepT = 0;
      },
    },
  });
}
