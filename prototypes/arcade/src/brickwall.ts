import * as THREE from "three";
import { mulberry32 } from "./random";
import type { GameId } from "./contracts";

export type BrickAction = { kind: "url"; href: string } | { kind: "game"; game: GameId };

export interface LinkBrick {
  id: string;
  label: string;
  action: BrickAction;
  mesh: THREE.Mesh;
}

export interface BrickWall {
  group: THREE.Group;
  links: LinkBrick[];
  hit(object: THREE.Object3D | null): LinkBrick | null;
  setHover(brick: LinkBrick | null): void;
  setPulse(bricks: LinkBrick[]): void;
  update(dt: number): void;
}

const PITCH_X = 0.42;
const PITCH_Y = 0.145;
const MORTAR = 0.014;
const COLS = 6;
const ROWS = 12;
const PX_X = 196;
const PX_Y = 68;
const WALL_W = 24;
const WALL_H = 6;
const WALL_Z = -2.4;
const WALL_LEFT = -WALL_W / 2;

const LINKS: { id: string; label: string; sub: string; action: BrickAction; x: number; row: number; accent: string }[] = [
  { id: "seeking", label: "SEEKING", sub: "SUMMER 2027 OPPORTUNITIES", action: { kind: "url", href: "mailto:brandon.randle1@lsu.edu?subject=Summer%202027%20opportunity" }, x: -1.5, row: 3, accent: "#F8B800" },
  { id: "experience", label: "EXPERIENCE", sub: "GRAND PRIX 68", action: { kind: "game", game: "racing" }, x: -1.5, row: 5, accent: "#2E9BFF" },
  { id: "projects", label: "PROJECTS", sub: "FULL STACK TACTICS", action: { kind: "game", game: "autobattler" }, x: -1.5, row: 7, accent: "#2E9BFF" },
  { id: "overview", label: "OVERVIEW", sub: "CHECKMATE", action: { kind: "game", game: "chess" }, x: -1.5, row: 9, accent: "#2E9BFF" },
  { id: "resume", label: "RÉSUMÉ", sub: "PDF", action: { kind: "url", href: "/resume/brandon-randle-resume.pdf" }, x: 1.45, row: 3, accent: "#FF5CB1" },
  { id: "linkedin", label: "LINKEDIN", sub: "brandon-randle-link", action: { kind: "url", href: "https://www.linkedin.com/in/brandon-randle-link/" }, x: 1.45, row: 5, accent: "#FF5CB1" },
  { id: "github", label: "GITHUB", sub: "cordialApple", action: { kind: "url", href: "https://github.com/cordialApple" }, x: 1.45, row: 7, accent: "#FF5CB1" },
  { id: "email", label: "EMAIL", sub: "brandon.randle1@lsu.edu", action: { kind: "url", href: "mailto:brandon.randle1@lsu.edu" }, x: 1.45, row: 9, accent: "#FF5CB1" },
];

function brickColor(rand: () => number): THREE.Color {
  const h = 0.775 + (rand() - 0.5) * 0.04 + (rand() < 0.12 ? 0.04 : 0);
  const s = 0.34 + rand() * 0.2;
  const l = 0.22 + rand() * 0.12;
  return new THREE.Color().setHSL(h, s, l, THREE.SRGBColorSpace);
}

function speckle(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rand: () => number, amount: number) {
  const img = ctx.getImageData(x, y, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, x, y);
}

function cellRect(col: number, row: number) {
  const off = row % 2 === 1 ? PX_X / 2 : 0;
  const m = Math.round((MORTAR / PITCH_X) * PX_X);
  return { x: col * PX_X + off + m / 2, y: row * PX_Y + m / 2, w: PX_X - m, h: PX_Y - m };
}

function makeWallTextures(anisotropy: number) {
  const W = PX_X * COLS;
  const H = PX_Y * ROWS;
  const color = document.createElement("canvas");
  const bump = document.createElement("canvas");
  color.width = bump.width = W;
  color.height = bump.height = H;
  const c = color.getContext("2d")!;
  const b = bump.getContext("2d")!;
  const rand = mulberry32(2026);

  c.fillStyle = "#16111f";
  c.fillRect(0, 0, W, H);
  speckle(c, 0, 0, W, H, rand, 26);
  b.fillStyle = "#000";
  b.fillRect(0, 0, W, H);

  for (let row = 0; row < ROWS; row++) {
    for (let col = -1; col < COLS; col++) {
      const r = cellRect(col, row);
      const base = brickColor(rand);
      for (const dx of [0, W]) {
        if (r.x + dx + r.w < 0 || r.x + dx > W) continue;
        const x = r.x + dx;
        c.fillStyle = `#${base.getHexString()}`;
        c.fillRect(x, r.y, r.w, r.h);
        const grad = c.createLinearGradient(0, r.y, 0, r.y + r.h);
        grad.addColorStop(0, "rgba(255,255,255,0.07)");
        grad.addColorStop(0.15, "rgba(255,255,255,0)");
        grad.addColorStop(0.85, "rgba(0,0,0,0)");
        grad.addColorStop(1, "rgba(0,0,0,0.28)");
        c.fillStyle = grad;
        c.fillRect(x, r.y, r.w, r.h);
        b.fillStyle = "#c8c8c8";
        b.fillRect(x, r.y, r.w, r.h);
      }
      for (let k = 0; k < 5; k++) {
        const edge = rand() < 0.5;
        const cx = r.x + (edge ? (rand() < 0.5 ? 0 : r.w) : rand() * r.w);
        const cy = r.y + (edge ? rand() * r.h : rand() < 0.5 ? 0 : r.h);
        const rad = 2 + rand() * 5;
        for (const dx of [0, W]) {
          c.fillStyle = "#120d1a";
          c.beginPath();
          c.arc(cx + dx, cy, rad, 0, Math.PI * 2);
          c.fill();
          b.fillStyle = "#202020";
          b.beginPath();
          b.arc(cx + dx, cy, rad, 0, Math.PI * 2);
          b.fill();
        }
      }
    }
  }
  speckle(c, 0, 0, W, H, rand, 34);
  speckle(b, 0, 0, W, H, rand, 70);

  const map = new THREE.CanvasTexture(color);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(bump);
  for (const t of [map, bumpMap]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(WALL_W / (PITCH_X * COLS), WALL_H / (PITCH_Y * ROWS));
    t.anisotropy = anisotropy;
  }
  return { map, bumpMap };
}

function brickCenter(x: number, row: number) {
  const off = row % 2 === 0 ? PITCH_X / 2 : 0;
  const col = Math.round((x - WALL_LEFT - off) / PITCH_X - 0.5);
  return new THREE.Vector2(WALL_LEFT + (col + 0.5) * PITCH_X + off, (row + 0.5) * PITCH_Y);
}

function makeHalo(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.filter = "blur(14px)";
  g.fillStyle = "#fff";
  g.beginPath();
  g.roundRect(46, 34, 164, 60, 10);
  g.fill();
  g.filter = "blur(4px)";
  g.globalAlpha = 0.9;
  g.strokeStyle = "#fff";
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(52, 40, 152, 48, 6);
  g.stroke();
  return new THREE.CanvasTexture(c);
}

function makeLinkFace(label: string, sub: string, accent: string, anisotropy: number) {
  const W = 512;
  const H = Math.round((W * (PITCH_Y - MORTAR)) / (PITCH_X - MORTAR));
  const face = document.createElement("canvas");
  const glow = document.createElement("canvas");
  face.width = glow.width = W;
  face.height = glow.height = H;
  const f = face.getContext("2d")!;
  const g = glow.getContext("2d")!;
  const rand = mulberry32(label.length * 97);

  f.fillStyle = "#2a1d47";
  f.fillRect(0, 0, W, H);
  speckle(f, 0, 0, W, H, rand, 30);
  f.strokeStyle = accent;
  f.lineWidth = 6;
  f.strokeRect(10, 10, W - 20, H - 20);
  g.fillStyle = "#000";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = accent;
  g.lineWidth = 6;
  g.strokeRect(10, 10, W - 20, H - 20);

  for (const ctx of [f, g]) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#F7EEDD";
    ctx.font = `800 ${Math.round(H * 0.4)}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
    ctx.fillText(label, W / 2, H * 0.44);
    ctx.fillStyle = accent;
    ctx.font = `600 ${Math.round(H * 0.17)}px ui-monospace, "Cascadia Mono", Consolas, monospace`;
    ctx.fillText(sub, W / 2, H * 0.78);
  }

  const map = new THREE.CanvasTexture(face);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const emissiveMap = new THREE.CanvasTexture(glow);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  emissiveMap.anisotropy = anisotropy;
  return { map, emissiveMap };
}

const IDLE_GLOW = 0.8;
const HOVER_GLOW = 2;
const IDLE_Z = 0.012;
const HOVER_Z = 0.045;

export function createBrickWall(renderer: THREE.WebGLRenderer): BrickWall {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const group = new THREE.Group();
  const tex = makeWallTextures(anisotropy);
  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(WALL_W, WALL_H),
    new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: 2.5,
      roughness: 0.9,
      metalness: 0,
      emissive: "#ffffff",
      emissiveMap: tex.map,
      emissiveIntensity: 0.3,
    }),
  );
  wall.position.set(0, WALL_H / 2, WALL_Z);
  group.add(wall);

  for (const x of [-1.6, 0, 1.6]) {
    const spot = new THREE.SpotLight("#C9A2FF", 14, 6, 0.8, 0.9, 2);
    spot.position.set(x, 4.4, WALL_Z + 0.9);
    spot.target.position.set(x, 1.1, WALL_Z);
    group.add(spot, spot.target);
  }

  const side = new THREE.MeshStandardMaterial({ color: "#1d1432", roughness: 0.85 });
  const haloMap = makeHalo();
  const haloGeo = new THREE.PlaneGeometry(PITCH_X * 1.7, PITCH_Y * 2.6);
  const halos = new Map<THREE.Object3D, THREE.MeshBasicMaterial>();
  const links: LinkBrick[] = LINKS.map((l) => {
    const { map, emissiveMap } = makeLinkFace(l.label, l.sub, l.accent, anisotropy);
    const face = new THREE.MeshStandardMaterial({
      map,
      emissive: "#ffffff",
      emissiveMap,
      emissiveIntensity: IDLE_GLOW,
      roughness: 0.6,
      metalness: 0,
    });
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(PITCH_X - MORTAR, PITCH_Y - MORTAR, 0.06),
      [side, side, side, side, face, side],
    );
    const c = brickCenter(l.x, l.row);
    mesh.position.set(c.x, c.y, WALL_Z + IDLE_Z);
    mesh.userData.glow = IDLE_GLOW;
    mesh.userData.z = IDLE_Z;
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({ map: haloMap, color: l.accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    halo.position.set(c.x, c.y, WALL_Z + 0.004);
    halo.raycast = () => {};
    group.add(mesh, halo);
    halos.set(mesh, halo.material);
    return { id: l.id, label: l.label, action: l.action, mesh };
  });

  let hover: LinkBrick | null = null;
  let pulse: LinkBrick[] = [];
  return {
    group,
    links,
    hit(object) {
      while (object) {
        const found = links.find((l) => l.mesh === object);
        if (found) return found;
        object = object.parent;
      }
      return null;
    },
    setHover(brick) {
      hover = brick;
    },
    setPulse(bricks) {
      pulse = bricks;
    },
    update(dt) {
      const k = 1 - Math.exp(-dt * 14);
      for (const l of links) {
        const on = l === hover || pulse.includes(l);
        const mat = (l.mesh.material as THREE.MeshStandardMaterial[])[4];
        mat.emissiveIntensity += ((on ? HOVER_GLOW : IDLE_GLOW) - mat.emissiveIntensity) * k;
        const z = WALL_Z + (on ? HOVER_Z : IDLE_Z);
        l.mesh.position.z += (z - l.mesh.position.z) * k;
        const halo = halos.get(l.mesh)!;
        halo.opacity += ((on ? 1 : 0) - halo.opacity) * k;
      }
    },
  };
}
