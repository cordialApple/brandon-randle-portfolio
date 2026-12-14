import * as THREE from "three";
import { buildWorld, W, H, PIVOT_Z, SNOW_TOP, SNOW_BOTTOM, SCREEN, type Interactable } from "./world";
import { findPath, type Pt } from "./nav";
import { buildIdentity, type StripMode } from "./identity";
import { buildPlayerSheet, DIR_ROW, PH, type Dir } from "./sprites";
import { Dialogue } from "./dialogue";
import { createSelect, drawBackdrop, drawCentered, drawCover, GAMES, SEL_W, SEL_H } from "./select";
import { textCanvas, widest } from "./font";
import { PAL, px } from "./palette";

type Phase = "overworld" | "dialogue" | "reveal" | "medium" | "dive" | "takeover" | "undive" | "unreveal";

const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const variant = new URLSearchParams(location.search).get("v") ?? "auto";
const IDLE_S = variant === "tour" ? 0.8 : 4;
const AUTOPILOT = variant !== "manual";
const WALK_SPEED = 82;
const REVEAL_S = reduced ? 0 : 2.4;
const SKIP_REVEAL_S = reduced ? 0 : 1.3;
const UNREVEAL_S = reduced ? 0 : 1.9;
const DIVE_S = reduced ? 0 : 1.25;
const UNDIVE_S = reduced ? 0 : 1.0;
const MED_H = 58;
const MED_MIN_W = 64;
const MED_FOV = 30;
const MED_PITCH = -5;
const FLAT_CENTER_Y = PIVOT_Z - H / 2;

const app = document.getElementById("app")!;
const overlay = document.getElementById("overlay") as HTMLCanvasElement;
const octx = overlay.getContext("2d")!;
const hintEl = document.getElementById("hint")!;
const pillsEl = document.getElementById("pills")!;
const takeover = document.getElementById("takeover")!;
const tcanvas = takeover.querySelector("canvas")!;
const tctx = tcanvas.getContext("2d")!;
tctx.imageSmoothingEnabled = false;

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(devicePixelRatio);
renderer.setSize(innerWidth, innerHeight);
renderer.setClearColor(0x000000, 1);
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const select = createSelect();
const world = buildWorld(buildPlayerSheet(), select.texture);
scene.add(world.root);
const selMat = world.selectMesh.material as THREE.MeshBasicMaterial;
const cabinet = world.interactables.find((i) => i.id === "cabinet")!;

const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 4000);
ortho.position.set(0, 0, 2000);
const persp = new THREE.PerspectiveCamera(MED_FOV, 1, 1, 1000);
let active: THREE.Camera = ortho;

const buf = new THREE.Vector2();
let scale = 1;
let flatH = H;

function layout(): void {
  renderer.setPixelRatio(devicePixelRatio);
  renderer.setSize(innerWidth, innerHeight);
  renderer.getDrawingBufferSize(buf);
  const dpr = devicePixelRatio;
  scale = Math.max(1, Math.floor(Math.min(buf.x / W, buf.y / H)));
  const halfW = Math.floor(buf.x / 2);
  const halfH = Math.floor(buf.y / 2);
  ortho.left = W / 2 - halfW / scale;
  ortho.right = ortho.left + buf.x / scale;
  ortho.top = FLAT_CENTER_Y + halfH / scale;
  ortho.bottom = ortho.top - buf.y / scale;
  ortho.updateProjectionMatrix();
  flatH = buf.y / scale;
  persp.aspect = buf.x / buf.y;
  persp.updateProjectionMatrix();

  const left = (halfW - (W / 2) * scale) / dpr;
  const top = (halfH - (H / 2) * scale) / dpr;
  Object.assign(overlay.style, {
    left: `${left}px`,
    top: `${top}px`,
    width: `${(W * scale) / dpr}px`,
    height: `${(H * scale) / dpr}px`,
  });
  const right = left + (W * scale) / dpr;
  const bottom = top + (H * scale) / dpr;
  stripMode = stripModeFor(left, top);
  identity.layout(stripMode, { left, top, right, bottom });
  Object.assign(hintEl.style, stripMode === "side"
    ? { left: `${right + (innerWidth - right) / 2}px`, bottom: "24px" }
    : { left: "50%", bottom: `${Math.max(6, (innerHeight - bottom) / 2 - 24)}px` });
  Object.assign(pillsEl.style, stripMode === "top" ? { top: "auto", bottom: "28px" } : { top: stripMode === "overlay" ? "52px" : "28px", bottom: "auto" });
  renderHint();
  sizeTakeover();
}

let stripMode: StripMode = "overlay";

function stripModeFor(left: number, top: number): StripMode {
  if (left >= 120) return "side";
  if (top >= 70) return "top";
  return "overlay";
}

type HintState = "controls" | "auto" | "off";
let hintState: HintState = "controls";
const HINTS: Record<Exclude<HintState, "off">, string[]> = {
  controls: ["ARROWS  move", "Z  interact", "or click"],
  auto: ["AUTO TOUR", "any key", "takes over"],
};

function setHint(state: HintState): void {
  if (state === hintState) return;
  hintState = state;
  renderHint();
}

function hintScale(lines: string[], avail: number): number {
  const preferred = Math.max(2, Math.round(scale / devicePixelRatio / 2));
  return Math.max(1, Math.min(preferred, Math.floor(avail / widest(lines))));
}

function renderHint(): void {
  hintEl.style.opacity = hintState === "off" ? "0" : "1";
  if (hintState === "off") return;
  const lines = HINTS[hintState];
  const stacked = stripMode === "side" ? lines : [lines.join("   ")];
  const avail = stripMode === "side" ? innerWidth - parseFloat(overlay.style.left) - parseFloat(overlay.style.width) - 16 : innerWidth - 16;
  const hs = hintScale(stacked, avail);
  hintEl.replaceChildren(
    ...stacked.map((text) => {
      const c = textCanvas(text, PAL.hi, "transparent", hs, 0, 2);
      c.className = "px";
      return c;
    }),
  );
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeIn = (t: number) => t * t * t;
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const rad = THREE.MathUtils.degToRad;

const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
const screenCenter = new THREE.Vector3((SCREEN.x0 + SCREEN.x1) / 2, (SCREEN.y0 + SCREEN.y1) / 2, PIVOT_Z);
const medTarget = new THREE.Vector3(W / 2, screenCenter.y, PIVOT_Z);

interface Pose {
  pos: THREE.Vector3;
  target: THREE.Vector3;
  tanHalf: number;
}

const newPose = (): Pose => ({ pos: new THREE.Vector3(), target: new THREE.Vector3(), tanHalf: 0 });
const poseA = newPose();
const poseB = newPose();
const poseMix = newPose();
const tweenFrom = newPose();
const lookDir = new THREE.Vector3();
const revealTarget = new THREE.Vector3();

function poseFromAngles(out: Pose, target: THREE.Vector3, viewH: number, tanHalf: number, yaw: number, pitch: number): Pose {
  const d = viewH / 2 / tanHalf;
  lookDir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  out.pos.copy(target).addScaledVector(lookDir, -d);
  out.target.copy(target);
  out.tanHalf = tanHalf;
  return out;
}

const medViewH = () => Math.max(MED_H, MED_MIN_W / persp.aspect);

function revealPose(e: number, out: Pose): Pose {
  const endH = medViewH();
  const viewH = flatH * Math.pow(endH / flatH, ease(e));
  const tanHalf = Math.max(Math.tan(rad(0.04)), (Math.tan(rad(MED_FOV / 2)) * Math.pow(e, 1.4) * viewH) / endH);
  revealTarget.set(W / 2, lerp(FLAT_CENTER_Y, medTarget.y, ease(e)), PIVOT_Z);
  const yaw = Math.sin(Math.PI * e) * 0.12;
  const pitch = rad(lerp(0, MED_PITCH, e)) - Math.sin(Math.PI * Math.min(1, e * 1.15)) * 0.5;
  return poseFromAngles(out, revealTarget, viewH, tanHalf, yaw, pitch);
}

function medPose(out: Pose): Pose {
  return poseFromAngles(out, medTarget, medViewH(), Math.tan(rad(MED_FOV / 2)), mouse.sx * 0.05, rad(MED_PITCH) + mouse.sy * 0.03);
}

function divePose(out: Pose): Pose {
  const tanHalf = Math.tan(rad(MED_FOV / 2));
  const sw = SCREEN.x1 - SCREEN.x0;
  const sh = SCREEN.y1 - SCREEN.y0;
  const visH = Math.min(sh, sw / persp.aspect) * 0.9;
  return poseFromAngles(out, screenCenter, visH, tanHalf, 0, 0);
}

function applyPose(p: Pose): void {
  persp.fov = THREE.MathUtils.radToDeg(2 * Math.atan(p.tanHalf));
  const d = p.pos.distanceTo(p.target);
  persp.near = Math.max(0.5, d - 700);
  persp.far = d + 900;
  persp.position.copy(p.pos);
  persp.up.set(0, 1, 0);
  persp.lookAt(p.target);
  persp.updateProjectionMatrix();
  active = persp;
}

function blendPose(a: Pose, b: Pose, t: number): Pose {
  poseMix.pos.copy(a.pos).lerp(b.pos, t);
  poseMix.target.copy(a.target).lerp(b.target, t);
  poseMix.tanHalf = lerp(a.tanHalf, b.tanHalf, t);
  return poseMix;
}

function applyReveal(): void {
  const e = ease(revealE);
  world.setShear(1 - smooth(clamp01(e * 1.1)));
  applyPose(revealPose(e, poseA));
  selMat.opacity = clamp01((e - 0.5) / 0.35);
}

const player = { x: 112, z: 192, dir: "right" as Dir, moving: false, walkT: 0 };
const keys = new Set<string>();
const dirOrder: Dir[] = [];
const dialogue = new Dialogue(octx);

let phase: Phase = "overworld";
let phaseT = 0;
let revealE = 0;
let revealS = REVEAL_S;

interface Walker {
  path: Pt[];
  then?: Interactable;
  auto: boolean;
}
let walker: Walker | null = null;
let auto = false;
let autoDone = false;
let autoQueue: Interactable[] = [];
let autoHold = 0;
let lastInput = 0;
const visited = new Set<string>();

function setPhase(p: Phase): void {
  phase = p;
  phaseT = 0;
}

function blocked(x: number, z: number): boolean {
  if (x - 5 < 2 || x + 5 > W - 2 || z - 3 < SNOW_TOP + 4 || z > SNOW_BOTTOM - 2) return true;
  return world.obstacles.some((o) => x + 5 > o.x0 && x - 5 < o.x1 && z > o.z0 && z - 3 < o.z1);
}

const KEYDIR: Record<string, Dir> = {
  ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down",
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
};

function updatePlayer(dt: number): void {
  const held = dirOrder.filter((d) => [...keys].some((k) => KEYDIR[k] === d));
  let dx = 0;
  let dz = 0;
  for (const d of held) {
    if (d === "left") dx = -1;
    if (d === "right") dx = 1;
    if (d === "up") dz = -1;
    if (d === "down") dz = 1;
  }
  player.moving = dx !== 0 || dz !== 0;
  if (player.moving) {
    if (!held.includes(player.dir)) player.dir = held[held.length - 1];
    const sp = WALK_SPEED * dt;
    const nx = player.x + dx * sp;
    if (!blocked(nx, player.z)) player.x = nx;
    const nz = player.z + dz * sp;
    if (!blocked(player.x, nz)) player.z = nz;
    player.walkT += dt;
    if (player.walkT > 1.2) setHint("off");
  } else player.walkT = 0;
}

function walkTo(target: Pt, then: Interactable | undefined, isAuto: boolean): boolean {
  const path = findPath(player, target, blocked, W, H);
  if (!path) return false;
  walker = { path: path.slice(1), then, auto: isAuto };
  return true;
}

function facing(dx: number, dz: number): Dir {
  if (Math.abs(dx) > Math.abs(dz)) return dx > 0 ? "right" : "left";
  return dz > 0 ? "down" : "up";
}

function updateWalker(dt: number): void {
  if (!walker) return;
  let budget = WALK_SPEED * dt;
  while (budget > 0 && walker.path.length) {
    const next = walker.path[0];
    const dx = next.x - player.x;
    const dz = next.z - player.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 0.01) player.dir = facing(dx, dz);
    if (dist <= budget) {
      player.x = next.x;
      player.z = next.z;
      walker.path.shift();
      budget -= dist;
    } else {
      player.x += (dx / dist) * budget;
      player.z += (dz / dist) * budget;
      budget = 0;
    }
  }
  player.moving = true;
  player.walkT += dt;
  if (walker.path.length) return;
  const { then } = walker;
  walker = null;
  player.moving = false;
  player.walkT = 0;
  if (then) {
    player.dir = then.stand.dir;
    talk(then);
  }
}

function startAuto(): void {
  auto = true;
  autoQueue = [...world.interactables.filter((i) => i.info && !visited.has(i.id)), cabinet];
  setHint("auto");
  nextAuto();
}

function nextAuto(): void {
  while (auto) {
    const t = autoQueue.shift();
    if (!t) {
      stopAuto(true);
      return;
    }
    if (walkTo(t.stand, t, true)) return;
  }
}

function stopAuto(finished = false): void {
  if (finished) autoDone = true;
  if (!auto) return;
  auto = false;
  autoHold = 0;
  if (walker?.auto) {
    walker = null;
    player.moving = false;
  }
  setHint("off");
}

function noteInput(): void {
  lastInput = time;
  stopAuto();
}

function placePlayer(): void {
  const side = player.dir === "left" || player.dir === "right";
  const cycle = side ? [1, 0] : [1, 0, 2, 0];
  const f = player.moving ? cycle[Math.floor(player.walkT * 7) % cycle.length] : 0;
  world.playerTex.offset.set(f / 3, 1 - (DIR_ROW[player.dir] + 1) / 4);
  world.playerMesh.position.set(Math.round(player.x), PH / 2, Math.round(player.z));
}

function interact(): void {
  const probe = { x: player.x, z: player.z - 2 };
  if (player.dir === "up") probe.z -= 9;
  if (player.dir === "down") probe.z += 8;
  if (player.dir === "left") probe.x -= 11;
  if (player.dir === "right") probe.x += 11;
  const hit = world.interactables.find((i) => probe.x >= i.zone.x0 && probe.x <= i.zone.x1 && probe.z >= i.zone.z0 && probe.z <= i.zone.z1);
  if (hit) talk(hit);
}

function talk(hit: Interactable): void {
  setPhase("dialogue");
  visited.add(hit.id);
  world.markVisited(hit.id);
  if (!auto) setHint("off");
  dialogue.open(hit.lines, player.z > 150, hit.choice, (choice) => {
    if (hit.id === "cabinet" && choice === 0) startReveal();
    else {
      setPhase("overworld");
      if (auto) nextAuto();
    }
  });
}

function startReveal(fast = false): void {
  stopAuto(true);
  walker = null;
  player.dir = "up";
  player.moving = false;
  setHint("off");
  identity.setInWorld(false);
  world.setMarkersShown(false);
  overlay.style.opacity = "0";
  revealE = 0;
  revealS = fast ? SKIP_REVEAL_S : REVEAL_S;
  setPhase("reveal");
}

function skipToGames(): void {
  if (phase !== "overworld" && phase !== "dialogue") return;
  dialogue.close();
  player.x = cabinet.stand.x;
  player.z = cabinet.stand.z;
  startReveal(true);
}

const identity = buildIdentity(skipToGames);

interface Pill {
  el: HTMLCanvasElement;
  text: string;
  fg: string;
  bg: string;
  onClick?: () => void;
}
let pills: Pill[] = [];
let pillTyping = 0;

function showPills(): void {
  pillsEl.replaceChildren();
  pills = [
    { text: "Welcome to my arcade", fg: PAL.white, bg: PAL.violet2 },
    { text: "Press start >", fg: PAL.sh3, bg: PAL.cyan, onClick: startDive },
    { text: "Esc  step back", fg: PAL.lav, bg: PAL.sh2, onClick: startUnreveal },
  ].map((p) => ({ ...p, el: document.createElement("canvas") }));
  for (const { el, onClick } of pills) {
    el.className = onClick ? "px btn" : "px";
    if (onClick) el.addEventListener("click", (e) => {
      e.stopPropagation();
      onClick();
    });
    pillsEl.appendChild(el);
  }
  pillTyping = reduced ? 999 : 0;
  pillsEl.style.display = "flex";
}

function renderPills(): void {
  let budget = pillTyping;
  const s = Math.max(2, Math.round(scale / devicePixelRatio / 1.5));
  for (const p of pills) {
    const n = Math.max(0, Math.min(p.text.length, Math.floor(budget)));
    budget -= p.text.length + 4;
    const shown = p.text.slice(0, n) + (n < p.text.length && n > 0 ? "_" : "");
    if (p.el.dataset.shown === shown && p.el.dataset.scale === String(s)) continue;
    p.el.dataset.shown = shown;
    p.el.dataset.scale = String(s);
    if (!shown) {
      p.el.style.visibility = "hidden";
      continue;
    }
    const src = textCanvas(shown, p.fg, p.bg, s);
    p.el.width = src.width;
    p.el.height = src.height;
    p.el.getContext("2d")!.drawImage(src, 0, 0);
    p.el.style.width = src.style.width;
    p.el.style.height = src.style.height;
    p.el.style.visibility = "visible";
  }
}

function hidePills(): void {
  pillsEl.style.display = "none";
}

function startDive(): void {
  if (phase !== "medium") return;
  hidePills();
  medPose(tweenFrom);
  setPhase("dive");
}

function startUnreveal(): void {
  if (phase !== "medium") return;
  hidePills();
  revealE = 1;
  setPhase("unreveal");
}

let takeoverTimer = 0;
function sizeTakeover(fill = takeover.dataset.fill === "1"): void {
  const aspect = SEL_W / SEL_H;
  let w: number;
  if (fill) {
    w = innerWidth / 0.9;
    if (w / aspect < innerHeight) w = (innerHeight / 0.9) * aspect;
    tcanvas.style.transition = "none";
  } else w = Math.min(innerWidth * 0.92, (innerHeight - 96) * aspect);
  tcanvas.style.width = `${w}px`;
  tcanvas.style.height = `${w / aspect}px`;
  if (fill) {
    void tcanvas.offsetWidth;
    tcanvas.style.transition = "";
  }
}

function drawGamePage(): void {
  const g = GAMES[select.selected];
  drawBackdrop(tctx);
  drawCentered(tctx, g.title, 12, PAL.white, 2, PAL.violet2);
  px(tctx, PAL.cyan, 90, 36, 76, 76);
  px(tctx, PAL.sh3, 92, 38, 72, 72);
  drawCover(tctx, g.id, 92, 38, 1);
  drawCentered(tctx, g.blurb, 124, PAL.lav);
  drawCentered(tctx, "GAME PAGE LOADS HERE", 146, PAL.goldLight);
  drawCentered(tctx, "ESC  BACK TO ARCADE", 170, PAL.hi);
}

function openTakeover(): void {
  tctx.drawImage(select.canvas, 0, 0);
  takeover.dataset.fill = "1";
  sizeTakeover(true);
  takeover.classList.add("on");
  takeover.style.opacity = "1";
  setPhase("takeover");
  clearTimeout(takeoverTimer);
  takeoverTimer = window.setTimeout(() => {
    drawGamePage();
    takeover.dataset.fill = "0";
    sizeTakeover(false);
  }, reduced ? 150 : 650);
}

function closeTakeover(): void {
  clearTimeout(takeoverTimer);
  tctx.drawImage(select.canvas, 0, 0);
  takeover.dataset.fill = "1";
  sizeTakeover(true);
  takeover.style.opacity = "0";
  takeover.classList.remove("on");
  setPhase("undive");
}

addEventListener("keydown", (e) => {
  const dir = KEYDIR[e.code];
  if (e.repeat && !dir) return;
  noteInput();
  const confirm = e.code === "KeyZ" || e.code === "Enter" || e.code === "Space";
  const cancel = e.code === "KeyX" || e.code === "ShiftLeft" || e.code === "ShiftRight";
  if (dir || confirm) e.preventDefault();

  if (dir) {
    walker = null;
    keys.add(e.code);
    const i = dirOrder.indexOf(dir);
    if (i >= 0) dirOrder.splice(i, 1);
    dirOrder.push(dir);
  }

  if (phase === "overworld" && confirm && !e.repeat) interact();
  else if (phase === "dialogue") {
    if (confirm && !e.repeat) dialogue.confirm();
    else if (cancel) dialogue.skip();
    else if (dir === "left") dialogue.move(-1);
    else if (dir === "right") dialogue.move(1);
  } else if (phase === "medium") {
    if (dir === "left") select.move(-1);
    else if (dir === "right") select.move(1);
    else if (confirm) startDive();
    else if (e.code === "Escape") startUnreveal();
  } else if (phase === "takeover" && (e.code === "Escape" || cancel)) closeTakeover();
});

addEventListener("keyup", (e) => keys.delete(e.code));
addEventListener("blur", () => keys.clear());

addEventListener("pointermove", (e) => {
  mouse.x = (e.clientX / innerWidth) * 2 - 1;
  mouse.y = -((e.clientY / innerHeight) * 2 - 1);
});

interface NativePt {
  x: number;
  y: number;
}

function toNative(e: MouseEvent): NativePt {
  const r = overlay.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
}

const inFrame = (p: NativePt) => p.x >= 0 && p.x < W && p.y >= 0 && p.y < H;

function propAt(x: number, y: number): Interactable | undefined {
  return world.interactables.find((i) => x >= i.hit.x0 && x <= i.hit.x1 && y >= i.hit.y0 && y <= i.hit.y1);
}

addEventListener("pointerdown", noteInput);

renderer.domElement.addEventListener("pointermove", (e) => {
  const over = phase === "overworld" && inFrame(toNative(e));
  renderer.domElement.classList.toggle("walkable", over || (phase === "dialogue" && dialogue.waiting));
});

const raycaster = new THREE.Raycaster();
renderer.domElement.addEventListener("click", (e) => {
  if (phase === "dialogue") {
    const p = toNative(e);
    dialogue.clickAt(p.x, p.y);
    return;
  }
  if (phase === "overworld") {
    const p = toNative(e);
    if (!inFrame(p)) return;
    setHint("off");
    const prop = propAt(p.x, p.y);
    if (prop) walkTo(prop.stand, prop, false);
    else walkTo({ x: p.x, z: p.y }, undefined, false);
    return;
  }
  if (phase !== "medium") return;
  const ndc = new THREE.Vector2((e.clientX / innerWidth) * 2 - 1, -((e.clientY / innerHeight) * 2 - 1));
  raycaster.setFromCamera(ndc, persp);
  const hit = raycaster.intersectObject(world.selectMesh)[0];
  if (!hit?.uv) return;
  const i = select.hit(hit.uv.x, hit.uv.y);
  if (i < 0) return;
  if (i === select.selected) startDive();
  else select.setSelected(i);
});

addEventListener("resize", layout);

function drawOverlay(t: number): void {
  octx.clearRect(0, 0, W, H);
  dialogue.draw(t);
}

const clock = new THREE.Clock();
let time = 0;

function frame(): void {
  tick(clock.getDelta());
  renderer.render(scene, active);
  requestAnimationFrame(frame);
}

function tick(raw: number): void {
  const dt = Math.min(0.05, raw);
  time += dt;
  phaseT += Math.min(0.25, raw);
  world.update(time);
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3);
  mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);

  switch (phase) {
    case "overworld":
      if (walker) updateWalker(dt);
      else updatePlayer(dt);
      if (AUTOPILOT && !auto && !autoDone && !walker && time - lastInput > IDLE_S) startAuto();
      active = ortho;
      world.setShear(1);
      break;
    case "dialogue":
      dialogue.update(dt);
      if (auto && dialogue.waiting) {
        if (dialogue.choosing) stopAuto(true);
        else if ((autoHold += dt) > 1.4 + dialogue.pageLength * 0.035) {
          autoHold = 0;
          dialogue.confirm();
        }
      }
      active = ortho;
      break;
    case "reveal": {
      revealE = revealS ? clamp01(phaseT / revealS) : 1;
      applyReveal();
      if (revealE >= 1) {
        world.setShear(0);
        setPhase("medium");
        showPills();
      }
      break;
    }
    case "medium":
      applyPose(medPose(poseA));
      selMat.opacity = 1;
      pillTyping += dt * 32;
      renderPills();
      break;
    case "dive": {
      const t = DIVE_S ? clamp01(phaseT / DIVE_S) : 1;
      applyPose(blendPose(tweenFrom, divePose(poseA), easeIn(t)));
      if (t >= 1) openTakeover();
      break;
    }
    case "takeover":
      applyPose(divePose(poseA));
      break;
    case "undive": {
      const t = UNDIVE_S ? clamp01(phaseT / UNDIVE_S) : 1;
      applyPose(blendPose(divePose(poseA), medPose(poseB), easeOut(t)));
      if (t >= 1) {
        setPhase("medium");
        showPills();
      }
      break;
    }
    case "unreveal": {
      revealE = UNREVEAL_S ? 1 - clamp01(phaseT / UNREVEAL_S) : 0;
      applyReveal();
      if (revealE <= 0) {
        world.setShear(1);
        active = ortho;
        overlay.style.opacity = "1";
        identity.setInWorld(true);
        world.setMarkersShown(true);
        lastInput = time;
        setPhase("overworld");
      }
      break;
    }
  }

  const launching = phase === "dive" || phase === "takeover";
  select.update(time, launching);
  placePlayer();
  drawOverlay(time);
}

layout();
requestAnimationFrame(frame);

Object.assign(window, {
  __arcade: {
    get phase() {
      return phase;
    },
    player,
    get auto() {
      return auto;
    },
    visited,
    reveal: startReveal,
    skip: skipToGames,
    step(n: number, dt = 1 / 60) {
      for (let i = 0; i < n; i++) tick(dt);
      renderer.render(scene, active);
      return phase;
    },
    goTo(x: number, z: number, dir: Dir = "up") {
      player.x = x;
      player.z = z;
      player.dir = dir;
    },
  },
});
