import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SCREEN_ASPECT, type Cabinet } from "./contracts";
import { mulberry32 } from "./random";
import { ADDITIVE } from "./shaders";

type V2 = [number, number];
type V3 = [number, number, number];

const PAL = {
  navy0: "#15162A",
  navy1: "#22223E",
  navy2: "#282A56",
  lavender: "#6863CF",
  violet: "#440A73",
  cyan: "#12D3F4",
  red: "#B22029",
};

const WIDTH = 0.66;
const PANEL_T = 0.018;
const INNER_W = WIDTH - PANEL_T * 2;
const PANEL_X = WIDTH / 2 - PANEL_T / 2;

const SCREEN_W = 0.46;
const SCREEN_H = SCREEN_W / SCREEN_ASPECT;
const TILT = THREE.MathUtils.degToRad(12);
const BEZEL_LEN = 0.5;
const BEZEL_INSET = 0.012;
const SCREEN_RECESS = 0.03;

const B0: V2 = [0.2, 1.03];
const B1: V2 = [B0[0] - Math.sin(TILT) * BEZEL_LEN, B0[1] + Math.cos(TILT) * BEZEL_LEN];

const CP_FRONT: V2 = [0.42, 0.965];
const CP_BACK: V2 = B0;
const CP_LEN = Math.hypot(CP_FRONT[0] - CP_BACK[0], CP_FRONT[1] - CP_BACK[1]);
const CP_ANGLE = Math.atan2(CP_BACK[1] - CP_FRONT[1], CP_FRONT[0] - CP_BACK[0]);
const OVERLAY_W = INNER_W - 0.016;
const OVERLAY_H = CP_LEN - 0.012;

const STICK_POS: V2 = [-0.13, 0];
const BUTTON_POS: V2[] = [
  [0.02, 0.012],
  [0.085, -0.004],
  [0.15, 0.004],
];
const BUTTON_COLORS = [PAL.cyan, PAL.lavender, PAL.violet];
const BUTTON_BASE_Y = 0.006;
const BUTTON_DIP = 0.006;
const BUTTON_HOLD = 0.08;
const STICK_MAX = THREE.MathUtils.degToRad(18);

const PROFILE: V2[] = [
  [-0.4, 0.003],
  [0.24, 0.003],
  [0.24, 0.84],
  [0.42, 0.91],
  CP_FRONT,
  B0,
  B1,
  [0.2, 1.525],
  [0.225, 1.797],
  [-0.4, 1.797],
];

const MARQUEE_BOTTOM: V2 = [0.195, 1.518];
const MARQUEE_TOP: V2 = [0.218, 1.795];

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) throw new Error("2d canvas context unavailable");
  return [c, g];
}

function colorTexture(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function strokeHexGrid(g: CanvasRenderingContext2D, w: number, h: number, r: number): void {
  const dx = r * Math.sqrt(3);
  const dy = r * 1.5;
  g.beginPath();
  for (let row = -1; row * dy < h + r; row++) {
    const off = row % 2 === 0 ? 0 : dx / 2;
    for (let cx = -dx + off; cx < w + dx; cx += dx) {
      const cy = row * dy;
      for (let k = 0; k <= 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
    }
  }
  g.stroke();
}

function chevronPath(g: CanvasRenderingContext2D, x: number, y: number, hh: number, t: number): void {
  const k = 0.7;
  g.beginPath();
  g.moveTo(x, y - hh);
  g.lineTo(x + t, y - hh);
  g.lineTo(x + t + hh * k, y);
  g.lineTo(x + t, y + hh);
  g.lineTo(x, y + hh);
  g.lineTo(x + hh * k, y);
  g.closePath();
}

const GLYPHS: Record<string, string[]> = {
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
};

function pixelTextWidth(text: string, px: number): number {
  return (text.length * 6 - 1) * px;
}

function fillPixelText(g: CanvasRenderingContext2D, text: string, x: number, y: number, px: number, gap: number): void {
  let cx = x;
  for (const ch of text) {
    const rows = GLYPHS[ch];
    if (rows) {
      rows.forEach((row, r) => {
        for (let col = 0; col < row.length; col++) {
          if (row[col] === "1") g.fillRect(cx + col * px, y + r * px, px - gap, px - gap);
        }
      });
    }
    cx += 6 * px;
  }
}

function createSideArt(): THREE.CanvasTexture {
  const W = 512;
  const H = 1024;
  const [c, g] = makeCanvas(W, H);
  const base = g.createLinearGradient(0, 0, W, 0);
  base.addColorStop(0, "#0d0e1d");
  base.addColorStop(1, PAL.navy1);
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);

  g.globalAlpha = 0.5;
  g.fillStyle = PAL.navy2;
  g.beginPath();
  g.moveTo(W * 0.35, 120);
  g.lineTo(W * 0.95, 60);
  g.lineTo(W * 0.8, 330);
  g.closePath();
  g.fill();
  g.fillStyle = PAL.violet;
  g.beginPath();
  g.moveTo(W * 0.55, 210);
  g.lineTo(W * 0.92, 150);
  g.lineTo(W * 0.7, 430);
  g.closePath();
  g.fill();
  g.globalAlpha = 1;

  g.lineWidth = 2;
  g.strokeStyle = "rgba(104,99,207,0.22)";
  strokeHexGrid(g, W, H, 24);

  const count = 6;
  for (let i = 0; i < count; i++) {
    const f = i / (count - 1);
    const x = 40 + f * 360;
    const y = 780 - f * 250;
    const hh = 34 + f * 30;
    chevronPath(g, x, y, hh, 18 + f * 10);
    g.fillStyle = i % 2 === 0 ? PAL.violet : PAL.navy2;
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = PAL.lavender;
    g.stroke();
  }
  g.save();
  g.shadowColor = PAL.cyan;
  g.shadowBlur = 12;
  g.lineWidth = 3;
  g.strokeStyle = PAL.cyan;
  chevronPath(g, 430, 515, 70, 8);
  g.stroke();
  g.beginPath();
  g.moveTo(0, 860);
  g.lineTo(W, 610);
  g.lineWidth = 2;
  g.stroke();
  g.restore();

  g.fillStyle = PAL.red;
  for (let i = 0; i < 3; i++) g.fillRect(300 + i * 26, 950, 16, 46);

  const fade = g.createLinearGradient(0, 0, W * 0.6, 0);
  fade.addColorStop(0, "rgba(9,10,20,0.92)");
  fade.addColorStop(1, "rgba(9,10,20,0)");
  g.fillStyle = fade;
  g.fillRect(0, 0, W, H);

  const tex = colorTexture(c);
  const zMin = PROFILE[0][0];
  const span = 0.86;
  tex.repeat.set(1 / span, 1 / 1.8);
  tex.offset.set(-zMin / span, 0);
  return tex;
}

function createKickArt(): THREE.CanvasTexture {
  const W = 512;
  const H = 256;
  const [c, g] = makeCanvas(W, H);
  g.fillStyle = PAL.navy0;
  g.fillRect(0, 0, W, H);
  g.fillStyle = PAL.red;
  g.fillRect(0, 10, W, 8);
  g.fillStyle = PAL.cyan;
  g.globalAlpha = 0.5;
  g.fillRect(0, 24, W, 2);
  g.globalAlpha = 1;
  g.fillStyle = "#07070f";
  for (let i = 0; i < 9; i++) g.fillRect(70 + i * 42, 90, 22, 110);
  g.strokeStyle = PAL.navy2;
  g.lineWidth = 2;
  for (let i = 0; i < 9; i++) g.strokeRect(70 + i * 42, 90, 22, 110);
  return colorTexture(c);
}

const PLATE_W = 0.58;
const PLATE_H = 0.17;
const PLATE_Y = 0.735;

function createPlateArt(): THREE.CanvasTexture {
  const W = Math.round((1024 * PLATE_W) / 0.5);
  const H = Math.round((W * PLATE_H) / PLATE_W);
  const [c, g] = makeCanvas(W, H);
  const bg = g.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1d1236");
  bg.addColorStop(1, "#0c0a1c");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(255,255,255,0.025)";
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  g.strokeStyle = "#FF5CB1";
  g.lineWidth = 4;
  g.strokeRect(10, 10, W - 20, H - 20);
  g.strokeStyle = "rgba(18,211,244,0.55)";
  g.lineWidth = 2;
  g.strokeRect(22, 22, W - 44, H - 44);

  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#F7EEDD";
  g.font = "bold 84px ui-monospace, Menlo, Consolas, monospace";
  g.fillText("BRANDON RANDLE", W / 2, H * 0.29);
  const role = "SOFTWARE ENGINEER / DATA SCIENTIST";
  let size = 56;
  do g.font = `bold ${size--}px ui-monospace, Menlo, Consolas, monospace`;
  while (g.measureText(role).width > W - 120);
  g.fillStyle = "#12D3F4";
  g.fillText("CS + MATH @ LSU", W / 2, H * 0.55);
  g.fillStyle = "#FF5CB1";
  g.fillText(role, W / 2, H * 0.77);
  return colorTexture(c);
}

function cpCanvasPoint(p: V2, W: number, H: number): V2 {
  return [(p[0] / OVERLAY_W + 0.5) * W, (0.5 + p[1] / OVERLAY_H) * H];
}

function createControlPanelArt(): THREE.CanvasTexture {
  const W = 1024;
  const H = Math.round((W * OVERLAY_H) / OVERLAY_W);
  const ppm = W / OVERLAY_W;
  const [c, g] = makeCanvas(W, H);
  const base = g.createLinearGradient(0, 0, 0, H);
  base.addColorStop(0, "#101124");
  base.addColorStop(1, PAL.navy1);
  g.fillStyle = base;
  g.fillRect(0, 0, W, H);
  g.lineWidth = 1.5;
  g.strokeStyle = "rgba(104,99,207,0.12)";
  strokeHexGrid(g, W, H, 18);

  g.fillStyle = PAL.red;
  g.fillRect(0, 6, W, 4);
  g.save();
  g.strokeStyle = "rgba(18,211,244,0.45)";
  g.lineWidth = 3;
  for (let x = -20; x < W + 40; x += 34) {
    g.beginPath();
    g.moveTo(x, H - 34);
    g.lineTo(x + 14, H - 18);
    g.lineTo(x + 28, H - 34);
    g.stroke();
  }
  g.restore();

  const [sx, sy] = cpCanvasPoint(STICK_POS, W, H);
  g.fillStyle = "#0a0a18";
  g.beginPath();
  g.arc(sx, sy, 0.045 * ppm, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 4;
  g.strokeStyle = PAL.lavender;
  g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = "rgba(104,99,207,0.5)";
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    g.beginPath();
    g.moveTo(sx + Math.cos(a) * 0.05 * ppm, sy + Math.sin(a) * 0.05 * ppm);
    g.lineTo(sx + Math.cos(a) * 0.058 * ppm, sy + Math.sin(a) * 0.058 * ppm);
    g.stroke();
  }

  BUTTON_POS.forEach((p, i) => {
    const [bx, by] = cpCanvasPoint(p, W, H);
    const color = BUTTON_COLORS[i] ?? PAL.cyan;
    g.save();
    g.shadowColor = color;
    g.shadowBlur = 10;
    g.lineWidth = 3;
    g.strokeStyle = color;
    g.beginPath();
    g.arc(bx, by, 0.025 * ppm, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  });
  return colorTexture(c);
}

function createWearMap(): THREE.CanvasTexture {
  const W = 512;
  const H = Math.round((W * OVERLAY_H) / OVERLAY_W);
  const ppm = W / OVERLAY_W;
  const [c, g] = makeCanvas(W, H);
  const rand = mulberry32(68);
  g.fillStyle = "rgb(150,150,150)";
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 6000; i++) {
    const v = Math.round(138 + rand() * 30);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(rand() * W, rand() * H, 1 + rand() * 1.5, 1 + rand() * 1.5);
  }
  g.lineWidth = 1;
  for (let i = 0; i < 70; i++) {
    const v = Math.round(100 + rand() * 110);
    g.strokeStyle = `rgba(${v},${v},${v},0.5)`;
    const x = rand() * W;
    const y = rand() * H;
    const a = rand() * Math.PI;
    const l = 8 + rand() * 40;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const polish = (p: V2, r: number) => {
    const [x, y] = cpCanvasPoint(p, W, H);
    const grad = g.createRadialGradient(x, y, 0, x, y, r * ppm);
    grad.addColorStop(0, "rgba(60,60,60,0.7)");
    grad.addColorStop(1, "rgba(60,60,60,0)");
    g.fillStyle = grad;
    g.fillRect(x - r * ppm, y - r * ppm, r * ppm * 2, r * ppm * 2);
  };
  polish(STICK_POS, 0.07);
  BUTTON_POS.forEach((p) => polish(p, 0.04));
  const rest = g.createLinearGradient(0, H * 0.75, 0, H);
  rest.addColorStop(0, "rgba(80,80,80,0)");
  rest.addColorStop(1, "rgba(80,80,80,0.55)");
  g.fillStyle = rest;
  g.fillRect(0, H * 0.75, W, H * 0.25);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

function createMarqueeArt(w: number, h: number): THREE.CanvasTexture {
  const W = 1024;
  const H = Math.round((W * h) / w);
  const [c, g] = makeCanvas(W, H);
  const bg = g.createLinearGradient(0, 0, W * 0.4, H);
  bg.addColorStop(0, PAL.navy0);
  bg.addColorStop(0.45, PAL.navy2);
  bg.addColorStop(1, PAL.violet);
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const glow = g.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.42, W * 0.5);
  glow.addColorStop(0, "rgba(104,99,207,0.35)");
  glow.addColorStop(1, "rgba(104,99,207,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, W, H);

  g.lineWidth = 1.5;
  g.strokeStyle = "rgba(18,211,244,0.08)";
  strokeHexGrid(g, W, H, 22);

  const px = 22;
  const title = "RANDLE";
  const tw = pixelTextWidth(title, px);
  const tx = Math.round((W - tw) / 2);
  const ty = Math.round(H * 0.2);
  g.fillStyle = "#07061a";
  fillPixelText(g, title, tx + 7, ty + 7, px, 2);
  const letters = g.createLinearGradient(0, ty, 0, ty + px * 7);
  letters.addColorStop(0, "#ffffff");
  letters.addColorStop(0.45, "#b9b5ff");
  letters.addColorStop(1, PAL.lavender);
  g.save();
  g.shadowColor = PAL.cyan;
  g.shadowBlur = 24;
  g.fillStyle = letters;
  fillPixelText(g, title, tx, ty, px, 2);
  g.restore();

  const spx = 9;
  const tag = "#68";
  const sw = pixelTextWidth(tag, spx);
  const sx = tx + tw - sw;
  const sy = ty + px * 7 + 40;
  g.save();
  g.shadowColor = PAL.cyan;
  g.shadowBlur = 14;
  g.fillStyle = PAL.cyan;
  fillPixelText(g, tag, sx, sy, spx, 1);
  g.fillRect(tx, sy + 14, sx - tx - 24, 6);
  g.restore();
  g.fillStyle = PAL.red;
  g.fillRect(tx, sy + 30, sx - tx - 24, 6);

  g.save();
  g.shadowColor = PAL.cyan;
  g.shadowBlur = 20;
  g.strokeStyle = PAL.cyan;
  g.lineWidth = 6;
  g.strokeRect(14, 14, W - 28, H - 28);
  g.restore();
  g.strokeStyle = "#05050c";
  g.lineWidth = 10;
  g.strokeRect(0, 0, W, H);
  return colorTexture(c);
}

function extrudeProfile(points: V2[], width: number, bevel: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(z, y)));
  const depth = width - bevel * 2;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 1,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildEdgeStrip(path: V2[], width: number, offset: number, lip: number): THREE.BufferGeometry {
  const n = path.length;
  const segN: V2[] = [];
  for (let i = 0; i < n - 1; i++) {
    const dz = path[i + 1][0] - path[i][0];
    const dy = path[i + 1][1] - path[i][1];
    const l = Math.hypot(dz, dy);
    segN.push([dy / l, -dz / l]);
  }
  const miter: V2[] = path.map((_, i) => {
    const a = segN[Math.max(0, i - 1)];
    const b = segN[Math.min(n - 2, i)];
    let mz = a[0] + b[0];
    let my = a[1] + b[1];
    const ml = Math.hypot(mz, my) || 1;
    mz /= ml;
    my /= ml;
    const s = Math.min(3, 1 / Math.max(0.2, mz * b[0] + my * b[1]));
    return [mz * s, my * s];
  });
  const at = (i: number, d: number): V2 => [path[i][0] + miter[i][0] * d, path[i][1] + miter[i][1] * d];
  const pos: number[] = [];
  const nor: number[] = [];
  const hw = width / 2;
  const ARC = 8;
  const arc = Array.from({ length: ARC + 1 }, (_, k) => {
    const a = (k / ARC) * Math.PI;
    const nx = -Math.cos(a) / hw;
    const nd = Math.sin(a) / lip;
    const l = Math.hypot(nx, nd);
    return { x: -hw * Math.cos(a), d: offset - lip + lip * Math.sin(a), nx: nx / l, nd: nd / l };
  });
  for (let i = 0; i < n - 1; i++) {
    const [nz, ny] = segN[i];
    const vertex = (end: number, k: number) => {
      const { x, d, nx, nd } = arc[k];
      const [z, y] = at(end, d);
      pos.push(x, y, z);
      nor.push(nx, ny * nd, nz * nd);
    };
    for (let k = 0; k < ARC; k++) {
      for (const [end, side] of [[i, k], [i, k + 1], [i + 1, k + 1], [i, k], [i + 1, k + 1], [i + 1, k]]) vertex(end, side);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return geo;
}

const GLASS_VERTEX = /* glsl */ `
varying vec3 vBounce;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vBounce = reflect(w.xyz - cameraPosition, normalize(mat3(modelMatrix) * normal));
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// a lamp strip overhead and the four blue links, as the curved glass would mirror them
const GLASS_FRAGMENT = /* glsl */ `
varying vec3 vBounce;
float pane(vec2 p, vec2 center, vec2 half_, float soft) {
  vec2 d = smoothstep(half_ + soft, half_ - soft, abs(p - center));
  return d.x * d.y;
}
void main() {
  vec3 r = normalize(vBounce);
  vec2 p = r.xy / max(r.z, 0.2);
  vec3 color = vec3(0.86, 0.80, 1.0) * pane(p, vec2(-0.2, 1.02), vec2(0.62, 0.07), 0.05) * 0.1;
  for (int i = 0; i < 4; i++) {
    color += vec3(0.02, 0.22, 1.0) * pane(p, vec2(-1.5, 0.62 - 0.27 * float(i)), vec2(0.22, 0.05), 0.05) * 0.07;
  }
  gl_FragColor = vec4(color, 1.0);
}`;

function roundedRectPath(path: THREE.Path, hw: number, hh: number, r: number): void {
  path.moveTo(-hw + r, -hh);
  path.lineTo(hw - r, -hh);
  path.quadraticCurveTo(hw, -hh, hw, -hh + r);
  path.lineTo(hw, hh - r);
  path.quadraticCurveTo(hw, hh, hw - r, hh);
  path.lineTo(-hw + r, hh);
  path.quadraticCurveTo(-hw, hh, -hw, hh - r);
  path.lineTo(-hw, -hh + r);
  path.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
}

function boxAt(w: number, h: number, d: number, x: number, y: number, z: number): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

interface Spring {
  x: number;
  v: number;
  target: number;
}

function stepSpring(s: Spring, omega: number, zeta: number, h: number): void {
  const a = -2 * zeta * omega * s.v - omega * omega * (s.x - s.target);
  s.v += a * h;
  s.x += s.v * h;
}

export function createCabinet(): Cabinet {
  const group = new THREE.Group();
  group.name = "cabinet";

  const laminate = new THREE.MeshStandardMaterial({ color: 0x0b0b12, roughness: 0.55, metalness: 0 });
  const blackPlastic = new THREE.MeshStandardMaterial({
    color: 0x0a0a10,
    roughness: 0.6,
  });
  const sideArtMat = new THREE.MeshStandardMaterial({ map: createSideArt(), roughness: 0.55, metalness: 0 });
  const tMolding = new THREE.MeshStandardMaterial({
    color: 0x12a89c,
    emissive: new THREE.Color(PAL.cyan),
    emissiveIntensity: 0.2,
    roughness: 0.38,
  });
  const kickMat = new THREE.MeshStandardMaterial({ map: createKickArt(), metalness: 0.5, roughness: 0.45 });
  const doorMetal = new THREE.MeshStandardMaterial({ color: 0x5a5d74, metalness: 0.85, roughness: 0.42 });
  const slotMat = new THREE.MeshStandardMaterial({ color: 0x050507, metalness: 0.3, roughness: 0.6 });
  const coinLightMat = new THREE.MeshStandardMaterial({
    color: 0x2a0508,
    emissive: new THREE.Color(PAL.red),
    emissiveIntensity: 1,
    roughness: 0.35,
  });
  const bezelMat = new THREE.MeshStandardMaterial({ color: 0x060609, roughness: 0.7, metalness: 0 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x010102, roughness: 0.9, metalness: 0 });
  const screwMat = new THREE.MeshStandardMaterial({ color: 0x8a8fa6, metalness: 1, roughness: 0.35 });
  const cpMat = new THREE.MeshStandardMaterial({
    color: 0xa6a2d2,
    map: createControlPanelArt(),
    roughnessMap: createWearMap(),
    roughness: 1,
    metalness: 0,
  });
  const shaftMat = new THREE.MeshStandardMaterial({ color: 0x9aa0b8, metalness: 0.9, roughness: 0.3 });
  const ballMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(PAL.red),
    roughness: 0.3,
  });

  const sideGeo = extrudeProfile(PROFILE, PANEL_T, 0.003);
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(sideGeo, [sideArtMat, laminate]);
    panel.name = s < 0 ? "sidePanelL" : "sidePanelR";
    panel.position.x = s * PANEL_X;
    panel.scale.x = s < 0 ? 1 : -1;
    group.add(panel);
  }

  const stripPath = [...PROFILE.slice(1), PROFILE[0]];
  const stripGeo = buildEdgeStrip(stripPath, PANEL_T + 0.004, 0.007, 0.0085);
  for (const s of [-1, 1]) {
    const strip = new THREE.Mesh(stripGeo, tMolding);
    strip.name = "tMolding";
    strip.position.x = s * PANEL_X;
    group.add(strip);
  }

  const kick = new THREE.Mesh(boxAt(INNER_W, 0.28, 0.02, 0, 0.14, 0.225), kickMat);
  kick.name = "kickPanel";
  group.add(kick);

  const front = new THREE.Mesh(boxAt(INNER_W, 0.56, 0.02, 0, 0.56, 0.23), laminate);
  front.name = "frontPanel";
  group.add(front);

  const back = new THREE.Mesh(boxAt(INNER_W, 1.51, 0.012, 0, 0.758, -0.394), laminate);
  back.name = "backPanel";
  group.add(back);

  const deck = new THREE.Mesh(
    extrudeProfile([[0.2, 0.84], [0.24, 0.84], [0.42, 0.91], CP_FRONT, CP_BACK], INNER_W, 0),
    laminate,
  );
  deck.name = "controlDeck";
  group.add(deck);

  const housing = new THREE.Mesh(
    extrudeProfile([[-0.39, 1.512], [0.08, 1.512], MARQUEE_BOTTOM, MARQUEE_TOP, [-0.39, 1.795]], INNER_W, 0),
    laminate,
  );
  housing.name = "marqueeHousing";
  group.add(housing);

  const coinSlot = new THREE.Group();
  coinSlot.name = "coinSlot";
  const doorY = 0.42;
  const mechX = [-0.055, 0.055];
  const lockGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.006, 20);
  lockGeo.rotateX(Math.PI / 2);
  lockGeo.translate(0, doorY - 0.09, 0.255);
  const doorGeo = mergeGeometries([
    boxAt(0.24, 0.3, 0.012, 0, doorY, 0.246),
    ...mechX.map((x) => boxAt(0.065, 0.12, 0.008, x, doorY + 0.04, 0.256)),
    lockGeo,
  ]);
  const slotsGeo = mergeGeometries(mechX.map((x) => boxAt(0.006, 0.034, 0.004, x, doorY + 0.065, 0.262)));
  const returnsGeo = mergeGeometries(mechX.map((x) => boxAt(0.03, 0.016, 0.006, x, doorY + 0.015, 0.263)));
  const door = new THREE.Mesh(doorGeo, doorMetal);
  door.name = "coinDoor";
  const slots = new THREE.Mesh(slotsGeo, slotMat);
  slots.name = "coinSlots";
  const returns = new THREE.Mesh(returnsGeo, coinLightMat);
  returns.name = "coinReturns";
  const doorFrame = new THREE.Mesh(
    mergeGeometries([
      boxAt(0.276, 0.016, 0.016, 0, doorY + 0.16, 0.247),
      boxAt(0.276, 0.016, 0.016, 0, doorY - 0.16, 0.247),
      boxAt(0.016, 0.336, 0.016, -0.13, doorY, 0.247),
      boxAt(0.016, 0.336, 0.016, 0.13, doorY, 0.247),
      boxAt(0.0025, 0.3, 0.004, 0, doorY, 0.2525),
    ]),
    doorMetal,
  );
  doorFrame.name = "coinDoorFrame";
  coinSlot.add(door, doorFrame, slots, returns);
  group.add(coinSlot);

  const plateFrame = new THREE.Mesh(boxAt(PLATE_W + 0.02, PLATE_H + 0.02, 0.008, 0, PLATE_Y, 0.244), bezelMat);
  plateFrame.name = "namePlateFrame";
  const plateArt = createPlateArt();
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(PLATE_W, PLATE_H),
    new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffffff, emissiveMap: plateArt, emissiveIntensity: 1, roughness: 0.3 }),
  );
  plate.name = "namePlate";
  plate.position.set(0, PLATE_Y, 0.2485);
  group.add(plateFrame, plate);

  const bezelFrame = new THREE.Object3D();
  bezelFrame.name = "bezelFrame";
  bezelFrame.position.set(0, B0[1] + (Math.cos(TILT) * BEZEL_LEN) / 2, B0[0] - (Math.sin(TILT) * BEZEL_LEN) / 2);
  bezelFrame.rotation.x = -TILT;
  group.add(bezelFrame);

  const bezelShape = new THREE.Shape();
  bezelShape.moveTo(-INNER_W / 2, -BEZEL_LEN / 2);
  bezelShape.lineTo(INNER_W / 2, -BEZEL_LEN / 2);
  bezelShape.lineTo(INNER_W / 2, BEZEL_LEN / 2);
  bezelShape.lineTo(-INNER_W / 2, BEZEL_LEN / 2);
  bezelShape.closePath();
  const hole = new THREE.Path();
  roundedRectPath(hole, SCREEN_W / 2 + 0.002, SCREEN_H / 2 + 0.002, 0.014);
  bezelShape.holes.push(hole);
  const bezelBevel = 0.003;
  const bezelDepth = 0.034;
  const bezelGeo = new THREE.ExtrudeGeometry(bezelShape, {
    depth: bezelDepth,
    bevelEnabled: true,
    bevelThickness: bezelBevel,
    bevelSize: bezelBevel,
    bevelSegments: 2,
    curveSegments: 6,
  });
  bezelGeo.translate(0, 0, -(bezelDepth + bezelBevel) - BEZEL_INSET);
  const bezel = new THREE.Mesh(bezelGeo, [bezelMat, lipMat]);
  bezel.name = "bezel";
  bezelFrame.add(bezel);

  const grilleMat = new THREE.MeshBasicMaterial({ color: 0x030308 });
  const grille = new THREE.Mesh(
    mergeGeometries(
      [-1, 1].flatMap((side) =>
        Array.from({ length: 4 }, (_, i) => boxAt(0.11, 0.0035, 0.001, side * 0.17, BEZEL_LEN / 2 - 0.018 - i * 0.0085, -BEZEL_INSET + 0.0005)),
      ),
    ),
    grilleMat,
  );
  grille.name = "speakerGrille";
  bezelFrame.add(grille);

  const glassGeo = new THREE.PlaneGeometry(SCREEN_W, SCREEN_H, 24, 20);
  const glassPos = glassGeo.getAttribute("position");
  const glassNormal = glassGeo.getAttribute("normal");
  const bulge = new THREE.Vector3();
  for (let i = 0; i < glassPos.count; i++) {
    const u = glassPos.getX(i) / (SCREEN_W / 2);
    const v = glassPos.getY(i) / (SCREEN_H / 2);
    glassPos.setZ(i, 0.012 * (1 - u * u) * (1 - v * v));
    bulge.set(u * 0.34, v * 0.3, 1).normalize();
    glassNormal.setXYZ(i, bulge.x, bulge.y, bulge.z);
  }
  const glassMat = new THREE.ShaderMaterial({
    vertexShader: GLASS_VERTEX,
    fragmentShader: GLASS_FRAGMENT,
    ...ADDITIVE,
  });
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.name = "screenGlass";
  glass.raycast = () => {};
  glass.position.z = -(BEZEL_INSET + SCREEN_RECESS) + 0.004;
  bezelFrame.add(glass);

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_W, SCREEN_H),
    new THREE.MeshBasicMaterial({ color: 0x05060a }),
  );
  screen.name = "screen";
  const screenOffset = BEZEL_INSET + SCREEN_RECESS;
  screen.position
    .copy(bezelFrame.position)
    .add(new THREE.Vector3(0, -Math.sin(TILT) * screenOffset, -Math.cos(TILT) * screenOffset));
  screen.rotation.x = -TILT;
  group.add(screen);

  const mDz = MARQUEE_TOP[0] - MARQUEE_BOTTOM[0];
  const mDy = MARQUEE_TOP[1] - MARQUEE_BOTTOM[1];
  const mAngle = Math.atan2(mDz, mDy);
  const mW = INNER_W - 0.024;
  const mH = Math.hypot(mDz, mDy) - 0.024;
  const marquee = new THREE.Mesh(
    new THREE.PlaneGeometry(mW, mH),
    new THREE.MeshStandardMaterial({
      color: 0x000000,
      roughness: 0.4,
      emissive: 0xffffff,
      emissiveMap: createMarqueeArt(mW, mH),
      emissiveIntensity: 2.5,
      toneMapped: false,
    }),
  );
  marquee.name = "marquee";
  marquee.rotation.x = mAngle;
  marquee.position.set(
    0,
    (MARQUEE_BOTTOM[1] + MARQUEE_TOP[1]) / 2 - Math.sin(mAngle) * 0.002,
    (MARQUEE_BOTTOM[0] + MARQUEE_TOP[0]) / 2 + Math.cos(mAngle) * 0.002,
  );
  group.add(marquee);

  const cpFrame = new THREE.Object3D();
  cpFrame.name = "controlPanelFrame";
  cpFrame.position.set(0, (CP_FRONT[1] + CP_BACK[1]) / 2, (CP_FRONT[0] + CP_BACK[0]) / 2);
  cpFrame.rotation.x = CP_ANGLE;
  group.add(cpFrame);

  const overlayGeo = new THREE.PlaneGeometry(OVERLAY_W, OVERLAY_H);
  overlayGeo.rotateX(-Math.PI / 2);
  const overlay = new THREE.Mesh(overlayGeo, cpMat);
  overlay.name = "controlPanelOverlay";
  overlay.position.y = 0.0008;
  cpFrame.add(overlay);

  const screwGeo = new THREE.SphereGeometry(0.0048, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const placeScrews = (parent: THREE.Object3D, points: V3[], tilt: number) => {
    const turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0));
    const squash = new THREE.Vector3(1, 0.45, 1);
    const heads = points.map((p) => screwGeo.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), turn, squash)));
    const screws = new THREE.Mesh(mergeGeometries(heads), screwMat);
    screws.name = "screws";
    parent.add(screws);
  };
  const corners = (hw: number, hh: number): V2[] => [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]];
  placeScrews(cpFrame, corners(OVERLAY_W / 2 - 0.014, OVERLAY_H / 2 - 0.018).map(([x, z]) => [x, 0.001, z]), 0);
  placeScrews(
    group,
    [
      ...corners(0.13, 0.16).map(([x, y]): V3 => [x, doorY + y, 0.255]),
      ...corners(INNER_W / 2 - 0.022, 0.105).map(([x, y]): V3 => [x, 0.135 + y, 0.235]),
    ],
    Math.PI / 2,
  );

  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.003, 32), blackPlastic);
  washer.position.set(STICK_POS[0], 0.0015, STICK_POS[1]);
  cpFrame.add(washer);

  const joystick = new THREE.Group();
  joystick.name = "joystick";
  joystick.position.set(STICK_POS[0], 0.003, STICK_POS[1]);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.065, 16), shaftMat);
  shaft.position.y = 0.0325;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.019, 24, 16), ballMat);
  ball.position.y = 0.07;
  joystick.add(shaft, ball);
  cpFrame.add(joystick);

  const ringGeo = new THREE.CylinderGeometry(0.0175, 0.0185, 0.006, 28);
  const capGeo = new THREE.CylinderGeometry(0.0135, 0.0135, 0.008, 28);
  capGeo.translate(0, 0.002, 0);
  const buttons: THREE.Object3D[] = BUTTON_POS.map((p, i) => {
    const color = new THREE.Color(BUTTON_COLORS[i] ?? PAL.cyan);
    const ring = new THREE.Mesh(ringGeo, blackPlastic);
    ring.position.set(p[0], 0.003, p[1]);
    cpFrame.add(ring);
    const btn = new THREE.Group();
    btn.name = `button${i}`;
    btn.position.set(p[0], BUTTON_BASE_Y, p[1]);
    const cap = new THREE.Mesh(
      capGeo,
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.12,
        roughness: 0.35,
      }),
    );
    btn.add(cap);
    cpFrame.add(btn);
    return btn;
  });

  const stick: Spring = { x: 0, v: 0, target: 0 };
  const btnState = buttons.map(() => ({ timer: 0, spring: { x: 0, v: 0, target: 0 } as Spring }));
  let coinFlash = 0;
  let time = 0;
  const STEP = 1 / 240;

  return {
    group,
    screen,
    screenSize: { w: SCREEN_W, h: SCREEN_H },
    marquee,
    coinSlot,
    joystick,
    buttons,
    coinExits: mechX.map((x) => new THREE.Vector3(x, doorY + 0.015, 0.27)),
    setJoystick(dir) {
      stick.target = -dir * STICK_MAX;
    },
    pressButton(index) {
      const b = btnState[index];
      if (b) b.timer = BUTTON_HOLD;
    },
    flashCoin() {
      coinFlash = 1;
    },
    update(dt) {
      const t = Math.min(Math.max(dt, 0), 0.1);
      time += t;
      for (const b of btnState) {
        b.timer = Math.max(0, b.timer - t);
        b.spring.target = b.timer > 0 ? -BUTTON_DIP : 0;
      }
      const n = Math.max(1, Math.ceil(t / STEP));
      const h = t / n;
      for (let k = 0; k < n; k++) {
        stepSpring(stick, 46, 0.75, h);
        for (const b of btnState) stepSpring(b.spring, 110, 0.65, h);
      }
      joystick.rotation.z = stick.x;
      btnState.forEach((b, i) => {
        const obj = buttons[i];
        if (obj) obj.position.y = BUTTON_BASE_Y + b.spring.x;
      });
      coinFlash = Math.max(0, coinFlash - t * 4);
      coinLightMat.emissiveIntensity = 0.35 + 1.65 * (0.5 + 0.5 * Math.sin(Math.PI * 2 * 1.2 * time)) + 5 * coinFlash;
    },
  };
}
