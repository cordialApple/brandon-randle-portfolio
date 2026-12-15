import * as THREE from "three";
import { createCabinet } from "./cabinet";
import { createScreenSystem, GAME_TITLE, LAUNCH_MS } from "./screen";
import { GAMES, type GameId } from "./contracts";
import { createEnvironment } from "./environment";
import { createBrickWall, type LinkBrick } from "./brickwall";
import { createCoinShower } from "./coins";
import { NES_H, NES_W } from "./contracts";

type Shot = "establish" | "front" | "dive" | "jackpot";
type Phase = "establish" | "gliding" | "attract" | "select" | "launching" | "diving" | "inside" | "returning" | "jackpot";

const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const app = document.getElementById("app")!;
const takeover = document.getElementById("takeover")!;

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", stencil: false, depth: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.02, 60);

const cabinet = createCabinet();
scene.add(cabinet.group);
const screen = createScreenSystem();
cabinet.screen.material = screen.material;
const env = createEnvironment(renderer, scene, camera, cabinet);
const wall = createBrickWall(renderer);
scene.add(wall.group);
const coins = createCoinShower(scene);

cabinet.group.updateMatrixWorld(true);
const screenCenter = new THREE.Vector3();
const screenNormal = new THREE.Vector3();
const screenUp = new THREE.Vector3();
cabinet.screen.getWorldPosition(screenCenter);
const screenQuat = cabinet.screen.getWorldQuaternion(new THREE.Quaternion());
screenNormal.set(0, 0, 1).applyQuaternion(screenQuat);
screenUp.set(0, 1, 0).applyQuaternion(screenQuat);

interface Pose { pos: THREE.Vector3; look: THREE.Vector3; up: THREE.Vector3 }

function diveDistance(): number {
  const vfov = THREE.MathUtils.degToRad(camera.fov);
  const t = Math.tan(vfov / 2);
  const { w, h } = cabinet.screenSize;
  return Math.max(h / 2 / t, w / 2 / (t * camera.aspect)) * 0.86;
}

function pose(shot: Shot): Pose {
  if (shot === "establish") {
    return {
      pos: new THREE.Vector3(1.55, 1.55, 3.9),
      look: new THREE.Vector3(0, 0.95, 0),
      up: new THREE.Vector3(0, 1, 0),
    };
  }
  if (shot === "jackpot") {
    return {
      pos: new THREE.Vector3(0.55, 0.95, 2.35),
      look: new THREE.Vector3(0, 0.55, 0.4),
      up: new THREE.Vector3(0, 1, 0),
    };
  }
  if (shot === "front") {
    const look = screenCenter.clone().addScaledVector(screenUp, -0.17);
    return {
      pos: look.clone().addScaledVector(screenNormal, 1.55 * THREE.MathUtils.clamp(1.75 / camera.aspect, 1, 2)).add(new THREE.Vector3(0, 0.08, 0)),
      look,
      up: new THREE.Vector3(0, 1, 0),
    };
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
`;
document.head.append(style);

const takeoverCanvas = document.createElement("canvas");
takeoverCanvas.width = NES_W;
takeoverCanvas.height = NES_H;
const back = document.createElement("button");
back.className = "esc";
back.textContent = "◂ Back to arcade (Esc)";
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
for (const a of document.querySelectorAll<HTMLAnchorElement>(".sr a[data-game]")) a.href = GAME_URL[a.dataset.game as GameId];
const frames = {} as Record<GameId, HTMLIFrameElement>;
const games = document.createElement("div");
games.className = "games";
document.body.append(games);
let shown: GameId | null = null;
function reveal() {
  if (!shown) return;
  const f = frames[shown];
  if (!f.classList.contains("ready") || !takeover.classList.contains("loaded")) return;
  f.classList.add("show");
  f.focus();
  f.contentWindow?.focus();
}
function preloadGames() {
  for (const g of GAMES) {
    if (frames[g]) continue;
    const f = document.createElement("iframe");
    f.title = GAME_TITLE[g];
    f.allow = "fullscreen";
    f.addEventListener("load", () => { f.classList.add("ready"); reveal(); });
    f.src = GAME_URL[g];
    games.append(f);
    frames[g] = f;
  }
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
  preloadGames();
  if (pendingGame) {
    screen.select(GAMES.indexOf(pendingGame));
    pendingGame = null;
    start();
  } else if (!swept && !reducedMotion) {
    swept = true;
    sweepT = -0.4;
  }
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

const SWEEP_STEP = 0.5;
const sweepRows = (() => {
  const left = wall.links.filter((l) => l.mesh.position.x < 0).sort((a, b) => b.mesh.position.y - a.mesh.position.y);
  const right = wall.links.filter((l) => l.mesh.position.x > 0).sort((a, b) => b.mesh.position.y - a.mesh.position.y);
  return left.map((l, i) => [l, right[i]].filter(Boolean) as LinkBrick[]);
})();
let sweepT: number | null = null;
let swept = false;

function stepSweep(dt: number) {
  if (sweepT === null) return;
  sweepT += dt;
  if (sweepT < 0) return;
  const row = Math.floor(sweepT / SWEEP_STEP);
  if (phase !== "select" || row >= sweepRows.length) {
    sweepT = null;
    wall.setPulse([]);
    if (phase === "select") screen.select(0);
    return;
  }
  const bricks = sweepRows[row];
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
  preloadGames();
  shown = game;
  takeover.classList.add("on");
  setTimeout(() => {
    takeover.classList.add("loaded");
    reveal();
  }, 450);
}

function exitGame() {
  if (phase !== "inside") return;
  takeover.classList.remove("on", "loaded");
  if (shown) {
    const f = frames[shown];
    const url = GAME_URL[shown];
    f.classList.remove("show");
    setTimeout(() => { f.classList.remove("ready"); f.src = url; }, 500);
  }
  shown = null;
  window.focus();
  phase = "returning";
  screen.setState("select");
  goTo("front", 1.4, () => {
    phase = "select";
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
function brickAt(x: number, y: number): LinkBrick | null {
  pointer.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObjects(wall.links.map((l) => l.mesh), false)[0];
  if (!hit) return null;
  const blocked = raycaster
    .intersectObject(cabinet.group, true)
    .some((h) => h.distance < hit.distance && h.object.visible && !(h.object as THREE.Mesh<THREE.BufferGeometry, THREE.Material>).material?.transparent);
  return blocked ? null : wall.hit(hit.object);
}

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
  pointer.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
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
    const live = part !== null && (part !== "screen" || phase === "attract" || pick !== null);
    renderer.domElement.style.cursor = live ? "pointer" : "default";
  }
});
function pickOnScreen() {
  const hit = screen.pick(hitUv);
  if (hit === "resume") return openResume();
  if (typeof hit !== "number") return;
  screen.select(hit);
  start();
}

renderer.domElement.addEventListener("click", (e) => {
  const brick = phase === "inside" ? null : brickAt(e.clientX, e.clientY);
  if (brick) return useBrick(brick);
  if (phase === "establish") return begin();
  const part = partAt(e.clientX, e.clientY);
  if (phase === "jackpot") {
    if (part === "screen" && screen.pick(hitUv) === "ok") dismissError();
    return;
  }
  if (part === "coin") {
    if (phase === "attract") insertCoin();
    mash();
  }
  else if (part === "stick") move(e.clientX < innerWidth / 2 ? -1 : 1);
  else if (part === "screen" && phase === "select") pickOnScreen();
  else if (part === "button1" || part === "button2") mash(Number(part.slice(6)));
  else if (part?.startsWith("button") || part === "screen") start();
});

addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  env.resize(innerWidth, innerHeight);
  if (phase === "inside") cur.pos.copy(pose("dive").pos);
});
env.resize(innerWidth, innerHeight);

screen.setState("attract");
setTimeout(() => (powerTarget = 1), reducedMotion ? 0 : 700);

const tmpColor = new THREE.Color();
const parallaxOffset = new THREE.Vector3();
const right = new THREE.Vector3();
const forward = new THREE.Vector3();
const clock = new THREE.Clock();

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

  let drift = 0;
  if (phase === "establish") drift = 0.18;
  else if (phase === "attract" || phase === "select") drift = 0.06;
  right.crossVectors(cur.up, forward.subVectors(cur.look, cur.pos)).normalize();
  parallaxOffset.lerp(right.multiplyScalar(-parallax.x * drift).addScaledVector(cur.up, -parallax.y * drift * 0.5), 1 - Math.exp(-dt * 3));
  if (phase === "establish") {
    const t = clock.elapsedTime * 0.12;
    camera.position.set(cur.pos.x + Math.sin(t) * 0.25, cur.pos.y, cur.pos.z + Math.cos(t) * 0.1).add(parallaxOffset);
  } else {
    camera.position.copy(cur.pos).add(parallaxOffset);
  }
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

  screen.averageColor(tmpColor);
  env.setScreenLight(tmpColor, 5.5 * power);
  env.setMarqueeLight(4 * power);
  env.render(dt);
}

let paused = false;
function frame() {
  const dt = Math.min(clock.getDelta(), 1 / 20);
  if (!paused) tick(dt);
  requestAnimationFrame(frame);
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
  setTimeout(begin, reducedMotion ? 0 : 1600);
}

if (import.meta.env.DEV) {
  Object.assign(window, {
    __arcade: {
      step(seconds: number) {
        for (let t = 0; t < seconds; t += 1 / 30) tick(1 / 30);
        clock.getDelta();
      },
      mash,
      pause(on: boolean) {
        paused = on;
      },
      sweep() {
        sweepT = 0;
      },
    },
  });
}
