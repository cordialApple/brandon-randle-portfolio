import * as THREE from "three";
import { createGlassWall } from "./glasswall";
import { mulberry32 } from "./random";
import { WALL_Z, type GameId } from "./contracts";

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
  setLayout(tall: boolean, halfView: number): void;
  setCompact(on: boolean): void;
  setBreath(on: boolean): void;
  setPower(power: number): void;
  update(dt: number): void;
}

const PITCH_X = 0.42;
const PITCH_Y = 0.145;
const MORTAR = 0.014;
const WALL_W = 24;
const WALL_H = 6;
const WIDE_SCALE = 1.55;
// lowers the wide layout so its panels sit centred on glass courses that start at the floor
const WIDE_DROP = PITCH_Y / 2;
const PHONE_SCALE = Math.sqrt(2.5);
const TALL_EDGE = 0.085;
const TALL_X_MAX = 0.75;
const LANDSCAPE_SPREAD = 0.15;
const WALL_LEFT = -WALL_W / 2;

const LINKS: { id: string; label: string; sub: string; action: BrickAction; x: number; row: number; tallRow: number; accent: string; compact?: [string, string] }[] = [
  { id: "seeking", label: "SEEKING", sub: "SUMMER 2027 OPPORTUNITIES", action: { kind: "url", href: "mailto:brandon.randle1@lsu.edu?subject=Summer%202027%20opportunity" }, x: -1.5, row: 3, tallRow: 14, accent: "#F8B800", compact: ["SEEKING INTERNSHIP", "SUMMER 2027"] },
  { id: "experience", label: "EXPERIENCE", sub: "GRAND PRIX 68", action: { kind: "game", game: "racing" }, x: -1.5, row: 5, tallRow: 16, accent: "#2E9BFF" },
  { id: "projects", label: "PROJECTS", sub: "FULL STACK TACTICS", action: { kind: "game", game: "autobattler" }, x: -1.5, row: 7, tallRow: 18, accent: "#2E9BFF" },
  { id: "overview", label: "OVERVIEW", sub: "CHECKMATE", action: { kind: "game", game: "chess" }, x: -1.5, row: 9, tallRow: 20, accent: "#2E9BFF" },
  { id: "resume", label: "RÉSUMÉ", sub: "PDF", action: { kind: "url", href: "/resume/brandon-randle-resume.pdf" }, x: 1.45, row: 3, tallRow: 14, accent: "#FF5CB1" },
  { id: "linkedin", label: "LINKEDIN", sub: "brandon-randle-link", action: { kind: "url", href: "https://www.linkedin.com/in/brandon-randle-link/" }, x: 1.45, row: 5, tallRow: 16, accent: "#FF5CB1" },
  { id: "github", label: "GITHUB", sub: "cordialApple", action: { kind: "url", href: "https://github.com/cordialApple" }, x: 1.45, row: 7, tallRow: 18, accent: "#FF5CB1" },
  { id: "email", label: "EMAIL", sub: "brandon.randle1@lsu.edu", action: { kind: "url", href: "mailto:brandon.randle1@lsu.edu" }, x: 1.45, row: 9, tallRow: 20, accent: "#FF5CB1" },
];

function speckle(ctx: CanvasRenderingContext2D, rand: () => number, amount: number) {
  const img = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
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

const PHONE_W = (PITCH_X - MORTAR) * PHONE_SCALE;
const PHONE_H = (PITCH_Y - MORTAR) * PHONE_SCALE;
const PHONE_GLOW = 0.11;
const PHONE_HALO_Z = 0.08;
const LINE_INSET = 0.015;

function makePhoneHalo(): THREE.CanvasTexture {
  const px = 360;
  const c = document.createElement("canvas");
  c.width = Math.round((PHONE_W + PHONE_GLOW * 2) * px);
  c.height = Math.round((PHONE_H + PHONE_GLOW * 2) * px);
  const g = c.getContext("2d")!;
  const m = (PHONE_GLOW + LINE_INSET) * px;
  g.strokeStyle = "#fff";
  for (const [blur, width, alpha] of [[13, 18, 0.8], [5, 8, 0.7], [1.5, 4, 0.8]]) {
    g.filter = `blur(${blur}px)`;
    g.globalAlpha = alpha;
    g.lineWidth = width;
    g.beginPath();
    g.roundRect(m, m, c.width - m * 2, c.height - m * 2, 3);
    g.stroke();
  }
  return new THREE.CanvasTexture(c);
}

const FACE_W = 512;
const FACE_H = Math.round((FACE_W * (PITCH_Y - MORTAR)) / (PITCH_X - MORTAR));
const FACE_FONT = 'ui-monospace, "Cascadia Mono", Consolas, monospace';

function compactLabelPx(labels: string[], maxPx = FACE_H * 0.6): number {
  const g = document.createElement("canvas").getContext("2d")!;
  g.font = `800 100px ${FACE_FONT}`;
  const widest = Math.max(...labels.map((l) => g.measureText(l).width));
  return Math.floor(Math.min(maxPx, ((FACE_W - 56) * 100) / widest));
}

function makeLinkFace(label: string, sub: string, accent: string, anisotropy: number, compactPx = 0, lines?: [string, string]) {
  const W = FACE_W;
  const H = FACE_H;
  const face = document.createElement("canvas");
  const glow = document.createElement("canvas");
  face.width = glow.width = W;
  face.height = glow.height = H;
  const f = face.getContext("2d")!;
  const g = glow.getContext("2d")!;
  const rand = mulberry32(label.length * 97);

  f.fillStyle = "#2a1d47";
  f.fillRect(0, 0, W, H);
  speckle(f, rand, 30);
  f.strokeStyle = accent;
  f.lineWidth = 6;
  f.strokeRect(10, 10, W - 20, H - 20);
  g.fillStyle = "#17123a";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = accent;
  g.lineWidth = 6;
  g.strokeRect(10, 10, W - 20, H - 20);

  for (const ctx of [f, g]) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#F7EEDD";
    if (lines) {
      ctx.font = `800 ${compactLabelPx([lines[1]], H * 0.46)}px ${FACE_FONT}`;
      ctx.fillText(lines[1], W / 2, H * 0.64);
      ctx.fillStyle = accent;
      ctx.font = `800 ${compactLabelPx([lines[0]], H * 0.3)}px ${FACE_FONT}`;
      ctx.fillText(lines[0], W / 2, H * 0.28);
      continue;
    }
    if (compactPx) {
      ctx.font = `800 ${compactPx}px ${FACE_FONT}`;
      ctx.fillText(label, W / 2, H * 0.53);
      continue;
    }
    ctx.font = `800 ${Math.round(H * 0.4)}px ${FACE_FONT}`;
    ctx.fillText(label, W / 2, H * 0.44);
    ctx.fillStyle = accent;
    ctx.font = `600 ${Math.round(H * 0.17)}px ${FACE_FONT}`;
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

const IDLE_GLOW = 1.15;
const HOVER_GLOW = 2;
const TOUCH_GLOW = 1.25;
const BREATH_GLOW = 0.4;
const HALO_IDLE = 0.4;
const HALO_BREATH = 0.2;
const HALO_DIMMED = 0.12;
const IDLE_Z = 0.045;
const HOVER_Z = 0.085;
const HALO_Z = 0.004;

export function createBrickWall(renderer: THREE.WebGLRenderer, galaxy: THREE.Texture | null): BrickWall {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const group = new THREE.Group();
  const glass = createGlassWall(WALL_W, WALL_H, galaxy, anisotropy);
  glass.mesh.position.set(0, WALL_H / 2, WALL_Z);
  group.add(glass.mesh);

  const side = new THREE.MeshStandardMaterial({ color: "#1d1432", roughness: 0.85 });
  const haloMap = makeHalo();
  const haloGeo = new THREE.PlaneGeometry(PITCH_X * 1.7, PITCH_Y * 2.6);
  const phoneHaloGeo = new THREE.PlaneGeometry(PHONE_W + PHONE_GLOW * 2, PHONE_H + PHONE_GLOW * 2);
  let phoneHaloMap: THREE.CanvasTexture | null = null;
  type Face = ReturnType<typeof makeLinkFace>;
  const parts: {
    def: (typeof LINKS)[number];
    face: THREE.MeshStandardMaterial;
    wide: Face;
    compact?: Face;
    halo: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
    spot: THREE.Vector2;
  }[] = [];
  let compact = false;
  let compactPx = 0;
  const links: LinkBrick[] = LINKS.map((l) => {
    const wide = makeLinkFace(l.label, l.sub, l.accent, anisotropy);
    const { map, emissiveMap } = wide;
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
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({ map: haloMap, color: l.accent, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    );
    halo.position.set(c.x, c.y, WALL_Z + HALO_Z);
    halo.raycast = () => {};
    group.add(mesh, halo);
    parts.push({ def: l, face, wide, halo, spot: c });
    return { id: l.id, label: l.label, action: l.action, mesh };
  });

  let hover: LinkBrick | null = null;
  let pulse: LinkBrick[] = [];
  let breath = false;
  let time = 0;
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
    setLayout(tall, halfView) {
      glass.alignRows((tall ? LINKS[0].tallRow + 0.5 : LINKS[0].row) * PITCH_Y);
      const phone = tall || compact;
      const scale = phone ? PHONE_SCALE : WIDE_SCALE;
      const tallX = Math.min(TALL_X_MAX, halfView - TALL_EDGE - PHONE_W / 2);
      for (const [i, l] of links.entries()) {
        const { def, halo, spot } = parts[i];
        const side = Math.sign(def.x);
        const x = tall ? side * tallX : spot.x + (phone ? side * LANDSCAPE_SPREAD : 0);
        const y = tall ? (def.tallRow + 0.5) * PITCH_Y : spot.y - WIDE_DROP;
        for (const m of [l.mesh, halo]) {
          m.position.x = x;
          m.position.y = y;
        }
        l.mesh.scale.set(scale, scale, 1);
        halo.scale.setScalar(phone ? 1 : WIDE_SCALE);
        halo.position.z = WALL_Z + (phone ? PHONE_HALO_Z : HALO_Z);
        halo.geometry = phone ? phoneHaloGeo : haloGeo;
        halo.material.map = phone ? (phoneHaloMap ??= makePhoneHalo()) : haloMap;
      }
    },
    setCompact(on) {
      if (on === compact) return;
      compact = on;
      if (on) compactPx ||= compactLabelPx(LINKS.map((k) => k.label));
      for (const p of parts) {
        const next = on ? (p.compact ??= makeLinkFace(p.def.label, p.def.sub, p.def.accent, anisotropy, compactPx, p.def.compact)) : p.wide;
        p.face.map = next.map;
        p.face.emissiveMap = next.emissiveMap;
      }
    },
    setPower(power) {
      glass.setPower(power);
    },
    setBreath(on) {
      breath = on;
    },
    update(dt) {
      time += dt;
      const k = 1 - Math.exp(-dt * 14);
      for (const [i, l] of links.entries()) {
        const on = l === hover || pulse.includes(l);
        const { face: mat, halo } = parts[i];
        const wave = 0.5 + 0.5 * Math.sin(time * 1.8 - i * 0.7);
        const idle = breath ? TOUCH_GLOW + BREATH_GLOW * wave : IDLE_GLOW;
        const haloIdle = !breath ? 0 : pulse.length ? HALO_DIMMED : HALO_IDLE + HALO_BREATH * wave;
        mat.emissiveIntensity += ((on ? HOVER_GLOW : idle) - mat.emissiveIntensity) * k;
        const z = WALL_Z + (on ? HOVER_Z : IDLE_Z);
        l.mesh.position.z += (z - l.mesh.position.z) * k;
        halo.material.opacity += ((on ? 1 : haloIdle) - halo.material.opacity) * k;
      }
    },
  };
}
