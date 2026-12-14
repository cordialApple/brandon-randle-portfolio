import * as THREE from "three";
import { PAL, makeCanvas, mulberry, px, drawArt } from "./palette";
import { drawText } from "./font";

export const W = 320;
export const H = 240;
export const PIVOT_Z = 100;
export const SNOW_TOP = 62;
export const SNOW_BOTTOM = 222;

const CAB ={ x0: 144, x1: 176, front: 100, back: 84, h: 46 };
export const SCREEN = { x0: 150, x1: 170, y0: 27, y1: 42 };

type Ctx = CanvasRenderingContext2D;

export function pixelTexture(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(canvas);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function mat(tex: THREE.Texture, double = false): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, side: double ? THREE.DoubleSide : THREE.FrontSide });
}

function upright(canvas: HTMLCanvasElement, x0: number, y0: number, z: number, double = true): THREE.Mesh {
  const g = new THREE.PlaneGeometry(canvas.width, canvas.height);
  const m = new THREE.Mesh(g, mat(pixelTexture(canvas), double));
  m.position.set(x0 + canvas.width / 2, y0 + canvas.height / 2, z);
  return m;
}

function flat(canvas: HTMLCanvasElement, x0: number, z0: number, y: number): THREE.Mesh {
  const g = new THREE.PlaneGeometry(canvas.width, canvas.height);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, mat(pixelTexture(canvas)));
  m.position.set(x0 + canvas.width / 2, y, z0 + canvas.height / 2);
  return m;
}

function side(canvas: HTMLCanvasElement, x: number, y0: number, zBack: number, facing: 1 | -1): THREE.Mesh {
  const g = new THREE.PlaneGeometry(canvas.width, canvas.height);
  g.rotateY((facing * Math.PI) / 2);
  const m = new THREE.Mesh(g, mat(pixelTexture(canvas)));
  m.position.set(x, y0 + canvas.height / 2, zBack + canvas.width / 2);
  return m;
}

function scallopEdge(ctx: Ctx, y: number, x0: number, x1: number, color: string, dir: 1 | -1, seed: number): void {
  const r = mulberry(seed);
  for (let x = x0; x < x1; x++) {
    px(ctx, color, x, y);
    if (x % 7 === 3 || (x % 7 === 4 && r() < 0.6)) px(ctx, color, x, y + dir);
  }
}

function paintGround(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(W, H);
  const r = mulberry(68);

  px(ctx, PAL.snow, 0, SNOW_TOP, W, SNOW_BOTTOM - SNOW_TOP);
  const alcove = { x0: 124, x1: 196, y0: 44 };
  px(ctx, PAL.snow, alcove.x0 + 4, alcove.y0, alcove.x1 - alcove.x0 - 8, SNOW_TOP - alcove.y0);
  px(ctx, PAL.snow, alcove.x0 + 1, alcove.y0 + 3, alcove.x1 - alcove.x0 - 2, SNOW_TOP - alcove.y0);
  px(ctx, PAL.snow, alcove.x0 + 2, alcove.y0 + 1, alcove.x1 - alcove.x0 - 4, 2);

  for (let y = SNOW_TOP; y < SNOW_BOTTOM; y++) {
    for (let x = 0; x < W; x++) if ((x + y) % 2 === 0 && r() < 0.035) px(ctx, PAL.snowAlt, x, y);
  }
  px(ctx, PAL.mid4, 0, SNOW_TOP, alcove.x0 + 1, 1);
  px(ctx, PAL.mid4, alcove.x1 - 1, SNOW_TOP, W - alcove.x1 + 1, 1);
  px(ctx, PAL.mid4, alcove.x0 + 4, alcove.y0, alcove.x1 - alcove.x0 - 8, 1);
  px(ctx, PAL.mid4, alcove.x0 + 2, alcove.y0 + 1, 2, 1);
  px(ctx, PAL.mid4, alcove.x1 - 4, alcove.y0 + 1, 2, 1);
  px(ctx, PAL.mid4, alcove.x0 + 1, alcove.y0 + 2, 1, 1);
  px(ctx, PAL.mid4, alcove.x1 - 2, alcove.y0 + 2, 1, 1);
  px(ctx, PAL.mid4, alcove.x0, alcove.y0 + 3, 1, SNOW_TOP - alcove.y0 - 3);
  px(ctx, PAL.mid4, alcove.x1 - 1, alcove.y0 + 3, 1, SNOW_TOP - alcove.y0 - 3);

  const band = { y0: 136, y1: 160 };
  px(ctx, PAL.floor, 0, band.y0, W, band.y1 - band.y0);
  const lane = { x0: 146, x1: 174 };
  px(ctx, PAL.floor, lane.x0, 106, lane.x1 - lane.x0, band.y0 - 106);
  px(ctx, PAL.floor, lane.x0 - 6, 100, lane.x1 - lane.x0 + 12, 10);

  for (let y = 100; y < band.y1; y++) {
    for (let x = 0; x < W; x++) {
      const inPath = (y >= band.y0 && y < band.y1) || (y >= 106 && x >= lane.x0 && x < lane.x1) || (y < 110 && x >= lane.x0 - 6 && x < lane.x1 + 6);
      if (inPath && (x * 3 + y * 5) % 11 === 0 && r() < 0.5) px(ctx, PAL.path, x, y);
    }
  }
  scallopEdge(ctx, band.y0, 0, lane.x0, PAL.pathDeep, 1, 3);
  scallopEdge(ctx, band.y0, lane.x1, W, PAL.pathDeep, 1, 4);
  scallopEdge(ctx, band.y1 - 1, 0, W, PAL.pathDeep, -1, 5);
  for (let y = 110; y < band.y0; y++) {
    px(ctx, PAL.pathDeep, lane.x0 - (y % 9 === 4 ? 1 : 0), y);
    px(ctx, PAL.pathDeep, lane.x1 - 1 + (y % 9 === 2 ? 1 : 0), y);
  }
  scallopEdge(ctx, 100, lane.x0 - 6, lane.x1 + 6, PAL.pathDeep, 1, 6);
  for (let y = 100; y < 110; y++) {
    px(ctx, PAL.pathDeep, lane.x0 - 6, y);
    px(ctx, PAL.pathDeep, lane.x1 + 5, y);
  }
  px(ctx, PAL.pathDeep, lane.x0 - 6, 109, 6, 1);
  px(ctx, PAL.pathDeep, lane.x1, 109, 6, 1);

  for (let y = 100; y < 128; y++) {
    for (let x = 132; x < 188; x++) {
      const d = ((x - 160) / 28) ** 2 + ((y - 104) / 22) ** 2;
      if (d < 1 && (x + y) % 2 === 0 && r() < 0.35 * (1 - d) * (1 - d)) px(ctx, PAL.hi, x, y);
    }
  }
  for (let y = 104; y < 114; y++) {
    for (let x = 152; x < 168; x++) if ((x + y) % 4 === 0 && r() < 0.12) px(ctx, PAL.cyan, x, y);
  }

  const tufts = [
    [20, 80], [64, 92], [96, 74], [236, 78], [292, 86], [210, 120], [28, 176], [84, 200], [122, 184],
    [200, 182], [248, 206], [300, 170], [12, 124], [304, 122], [176, 202], [56, 132], [270, 130],
  ];
  for (const [x, y] of tufts) {
    px(ctx, PAL.mid3, x, y, 1, 1);
    px(ctx, PAL.mid3, x + 1, y - 1, 1, 1);
    px(ctx, PAL.mid3, x + 2, y, 1, 1);
    px(ctx, PAL.mid3, x + 4, y, 1, 1);
    px(ctx, PAL.mid3, x + 5, y - 1, 1, 1);
    px(ctx, PAL.mid3, x + 6, y, 1, 1);
  }
  for (let i = 0; i < 46; i++) {
    const x = Math.floor(r() * W);
    const y = SNOW_TOP + 3 + Math.floor(r() * (SNOW_BOTTOM - SNOW_TOP - 8));
    if (y > band.y0 - 2 && y < band.y1 + 2) continue;
    px(ctx, PAL.hi, x, y);
  }

  for (let i = 0; i < 9; i++) {
    const x = 6 + i * 12;
    const y = 196 - Math.round(i * 0.9) + (i % 2 ? 3 : 0);
    px(ctx, PAL.mid4, x, y, 2, 1);
    px(ctx, PAL.mid4, x + 1, y + 1, 2, 1);
  }

  for (let y = 110; y < 124; y++) {
    for (let x = 22; x < 62; x++) {
      const d = ((x - 41) / 20) ** 2 + ((y - 118) / 7) ** 2;
      if (d < 1 && (x + y) % 2 === 0 && r() < 0.5 * (1 - d)) px(ctx, PAL.cyan, x, y);
    }
  }
  scallopEdge(ctx, SNOW_BOTTOM - 1, 0, W, PAL.mid4, -1, 9);
  for (let x = 0; x < W; x++) if (x % 3 === 0) px(ctx, PAL.mid3, x, SNOW_BOTTOM - 3);
  return c;
}

function paintCliff(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(W, 18);
  const r = mulberry(222);
  px(ctx, PAL.sh3, 0, 0, W, 18);
  for (let row = 0; row < 4; row++) {
    const off = row % 2 ? 5 : 0;
    for (let x = -10 + off; x < W; x += 10) {
      const y = 2 + row * 4;
      const w = 8 + Math.floor(r() * 2);
      px(ctx, PAL.sh2, x + 1, y, w - 2, 3);
      px(ctx, PAL.sh1, x + 1, y, w - 3, 1);
      px(ctx, PAL.sh1, x + 1, y, 1, 2);
    }
  }
  for (let x = 0; x < W; x++) {
    px(ctx, PAL.mid4, x, 0);
    if (x % 5 === 1 || x % 5 === 2) px(ctx, PAL.mid4, x, 1);
    if (x % 10 === 2) px(ctx, PAL.mid4, x, 2);
  }
  for (let y = 13; y < 18; y++) {
    for (let x = 0; x < W; x++) if ((x + y) % 2 === 0 || y > 15) px(ctx, "#000000", x, y);
  }
  return c;
}

function paintCliffSide(depth: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(depth, 18);
  px(ctx, PAL.sh3, 0, 0, depth, 18);
  for (let x = 0; x < depth; x += 9) {
    px(ctx, PAL.sh2, x + 1, 3, 7, 4);
    px(ctx, PAL.sh2, x + 5, 9, 7, 3);
  }
  px(ctx, PAL.mid4, 0, 0, depth, 1);
  return c;
}

function paintTrunk(w: number, h: number, seed: number, dim: boolean): HTMLCanvasElement {
  const pad = 8;
  const [c, ctx] = makeCanvas(w + pad * 2, h);
  const r = mulberry(seed);
  const body = dim ? "#121326" : PAL.sh2;
  const lite = dim ? "#1A1B33" : PAL.sh1;
  const edge = dim ? "#0B0C18" : PAL.sh3;
  px(ctx, body, pad, 0, w, h);
  px(ctx, edge, pad, 0, 1, h);
  px(ctx, edge, pad + w - 1, 0, 1, h);
  px(ctx, lite, pad + 2, 0, 1, h);
  px(ctx, lite, pad + Math.floor(w / 2) + 1, 0, 1, h);
  for (let y = 4; y < h - 6; y += 7 + Math.floor(r() * 6)) {
    const x = pad + 2 + Math.floor(r() * (w - 4));
    px(ctx, edge, x, y, 2, 1);
    px(ctx, edge, x + 1, y + 1, 1, 2);
  }
  for (let i = 0; i < 3; i++) {
    const y = 6 + Math.floor(r() * (h * 0.5));
    const left = r() < 0.5;
    for (let k = 0; k < 6; k++) {
      const x = left ? pad - 1 - k : pad + w + k;
      px(ctx, body, x, y - Math.floor(k / 2), 1, 1);
    }
  }
  px(ctx, body, pad - 1, h - 3, 1, 3);
  px(ctx, body, pad + w, h - 3, 1, 3);
  if (!dim) {
    for (let x = pad - 2; x < pad + w + 2; x++) if ((x + h) % 2 === 0) px(ctx, PAL.snow, x, h - 1);
    px(ctx, PAL.snow, pad, h - 2, 2, 1);
    px(ctx, PAL.snow, pad + w - 3, h - 2, 2, 1);
  }
  return c;
}

function shard(ctx: Ctx, cx: number, baseY: number, halfW: number, h: number, light: string, dark: string, edge: string, tip: string): void {
  for (let i = 0; i < h; i++) {
    const t = i / h;
    const hw = Math.max(0, Math.round(halfW * Math.min(1, t * 2.2)));
    const y = baseY - h + i;
    px(ctx, edge, cx - hw - 1, y, 1, 1);
    px(ctx, edge, cx + hw + 1, y, 1, 1);
    if (hw > 0) {
      px(ctx, light, cx - hw, y, hw, 1);
      px(ctx, dark, cx, y, hw + 1, 1);
    } else px(ctx, tip, cx, y, 1, 1);
  }
  px(ctx, edge, cx, baseY - h - 1, 1, 1);
  px(ctx, tip, cx - 1, baseY - h + 3, 1, Math.floor(h * 0.4));
}

function paintCyanCrystals(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(26, 30);
  shard(ctx, 6, 28, 3, 14, "#A4E4FC", PAL.cyanDeep, PAL.sh3, PAL.white);
  shard(ctx, 19, 28, 3, 12, "#A4E4FC", PAL.cyanDeep, PAL.sh3, PAL.white);
  shard(ctx, 12, 28, 4, 24, PAL.cyan, PAL.cyanDeep, PAL.sh3, PAL.white);
  px(ctx, PAL.snow, 1, 27, 24, 3);
  px(ctx, PAL.hi, 3, 27, 6, 1);
  px(ctx, PAL.hi, 15, 27, 7, 1);
  px(ctx, PAL.mid4, 0, 29, 26, 1);
  return c;
}

function paintVioletCrystals(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(26, 26);
  shard(ctx, 7, 24, 3, 16, PAL.violet2, PAL.violet3, PAL.sh3, PAL.hi);
  shard(ctx, 18, 24, 3, 20, PAL.violet, PAL.violet3, PAL.sh3, PAL.hi);
  shard(ctx, 12, 24, 2, 10, PAL.violet2, PAL.violet, PAL.sh3, PAL.hi);
  px(ctx, PAL.snow, 2, 23, 22, 3);
  px(ctx, PAL.mid4, 1, 25, 24, 1);
  return c;
}

function paintBrazier(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(12, 22);
  const art = [
    "....rr......",
    "...rRr..r...",
    "..rRyRr.rr..",
    "..rRyyRrRr..",
    ".rRRyyRRr...",
    ".rRyyyyRr...",
    "kkkkkkkkkkkk",
    "kmmmmmmmmmmk",
    ".kmMMMMMMmk.",
    "..kkkkkkkk..",
    ".....kk.....",
    ".....km.....",
    ".....km.....",
    ".....km.....",
    ".....km.....",
    ".....km.....",
    "....kmmk....",
    "...kmmmmk...",
    "..kkkkkkkk..",
  ];
  const map = { r: PAL.red, R: PAL.redHot, y: PAL.goldLight, k: PAL.sh3, m: PAL.pillar, M: PAL.mid4 };
  drawArt(ctx, art, map, 0, 3, frame === 1);
  if (frame === 1) {
    px(ctx, PAL.red, 7, 1, 1, 1);
    px(ctx, PAL.redHot, 5, 2, 1, 1);
  } else px(ctx, PAL.red, 3, 1, 1, 1);
  return c;
}

function paintSign(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(18, 20);
  px(ctx, PAL.sh3, 0, 0, 18, 11);
  px(ctx, PAL.mid3, 1, 1, 16, 9);
  px(ctx, PAL.hi, 1, 1, 16, 1);
  px(ctx, PAL.mid4, 1, 9, 16, 1);
  px(ctx, PAL.lav, 3, 3, 9, 1);
  px(ctx, PAL.lav, 3, 5, 12, 1);
  px(ctx, PAL.lav, 3, 7, 7, 1);
  px(ctx, PAL.sh3, 7, 11, 4, 9);
  px(ctx, PAL.pillar, 8, 11, 2, 9);
  px(ctx, PAL.snow, 5, 18, 8, 2);
  px(ctx, PAL.hi, 6, 18, 2, 1);
  return c;
}

function paintRock(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(14, 9);
  const art = [
    "....wwwww.....",
    "..wwWWWWwww...",
    ".kwwwwwwwwwk..",
    ".kddDDddddddk.",
    "kddDddddddddk.",
    "kddddddddddddk",
    "kdddddddddddDk",
    ".kkddddddddkk.",
    "..kkkkkkkkkk..",
  ];
  drawArt(ctx, art, { w: PAL.snow, W: PAL.hi, k: PAL.sh3, d: PAL.pillar, D: PAL.mid4 }, 0, 0);
  return c;
}

function paintSparkle(frame: number): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(11, 11);
  const big = [
    ".....y.....",
    ".....y.....",
    "....yYy....",
    "....yYy....",
    "..yyYWYyy..",
    "yyYYWWWYYyy",
    "..yyYWYyy..",
    "....yYy....",
    "....yYy....",
    ".....y.....",
    ".....y.....",
  ];
  const small = [
    "...........",
    "...........",
    ".....y.....",
    ".....y.....",
    "....yYy....",
    "..yyYWYyy..",
    "....yYy....",
    ".....y.....",
    ".....y.....",
    "...........",
    "...........",
  ];
  drawArt(ctx, frame === 0 ? big : small, { y: PAL.gold, Y: PAL.goldLight, W: "#FCFCFC" }, 0, 0);
  return c;
}

function paintMarker(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(7, 6);
  drawArt(ctx, ["kkkkkkk", "kcccCck", ".kcCck.", "..kck..", "...k...", "......."], { k: PAL.sh3, c: PAL.cyan, C: PAL.white }, 0, 0);
  return c;
}

function paintCabFront(): HTMLCanvasElement {
  const w = CAB.x1 - CAB.x0;
  const [c, ctx] = makeCanvas(w, CAB.h);
  const row = (y: number) => CAB.h - 1 - y;
  px(ctx, PAL.pillar, 0, 0, w, CAB.h);
  px(ctx, PAL.violet2, 0, 0, 2, CAB.h);
  px(ctx, PAL.violet2, w - 2, 0, 2, CAB.h);
  px(ctx, PAL.hi, 1, 0, 1, CAB.h);
  px(ctx, PAL.hi, w - 2, 0, 1, CAB.h);
  px(ctx, PAL.sh3, 0, 0, 1, CAB.h);
  px(ctx, PAL.sh3, w - 1, 0, 1, CAB.h);

  const sx0 = SCREEN.x0 - CAB.x0 - 2;
  const sw = SCREEN.x1 - SCREEN.x0 + 4;
  px(ctx, PAL.sh3, sx0, row(SCREEN.y1 + 1), sw, SCREEN.y1 - SCREEN.y0 + 4);
  px(ctx, PAL.mid3, sx0 - 1, row(SCREEN.y1 + 2), sw + 2, 1);
  px(ctx, PAL.mid4, sx0 - 1, row(SCREEN.y0 - 2), sw + 2, 1);

  px(ctx, PAL.sh3, 2, row(17), w - 4, 3);
  const door = { x: 9, w: 14 };
  px(ctx, PAL.sh3, door.x - 1, row(14), door.w + 2, 11);
  px(ctx, PAL.mid4, door.x, row(13), door.w, 9);
  px(ctx, PAL.mid3, door.x, row(13), door.w, 1);
  for (const sx of [door.x + 3, door.x + 9]) {
    px(ctx, PAL.sh3, sx - 1, row(11), 4, 6);
    px(ctx, PAL.red, sx, row(10), 2, 4);
    px(ctx, PAL.redHot, sx, row(9), 1, 2);
  }
  px(ctx, PAL.sh3, 2, row(3), w - 4, 4);
  px(ctx, PAL.sh1, 2, row(3), w - 4, 1);
  return c;
}

function paintCabSide(): HTMLCanvasElement {
  const d = CAB.front - CAB.back;
  const [c, ctx] = makeCanvas(d, CAB.h);
  px(ctx, PAL.sh2, 0, 0, d, CAB.h);
  for (let y = 0; y < CAB.h; y++) {
    const x = Math.round((y / CAB.h) * d * 0.8);
    px(ctx, PAL.violet2, Math.max(0, d - 4 - x), y, 4, 1);
    px(ctx, PAL.cyanDeep, Math.max(0, d - 6 - x), y, 1, 1);
  }
  px(ctx, PAL.sh3, 0, CAB.h - 4, d, 4);
  return c;
}

function paintMarqueeFront(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(34, 10);
  px(ctx, PAL.sh3, 0, 0, 34, 10);
  px(ctx, PAL.violet, 1, 1, 32, 8);
  px(ctx, PAL.violet2, 1, 7, 32, 2);
  drawText(ctx, "PLAY", 6, 1, PAL.cyan, 1, PAL.sh3);
  px(ctx, PAL.goldLight, 2, 3, 1, 1);
  px(ctx, PAL.goldLight, 31, 5, 1, 1);
  px(ctx, PAL.hi, 1, 1, 32, 1);
  return c;
}

function paintMarqueeTop(): HTMLCanvasElement {
  const d = CAB.front + 1 - CAB.back;
  const [c, ctx] = makeCanvas(34, d);
  px(ctx, PAL.pillar, 0, 0, 34, d);
  px(ctx, PAL.sh3, 0, 0, 34, 1);
  px(ctx, PAL.sh3, 0, 0, 1, d);
  px(ctx, PAL.sh3, 33, 0, 1, d);
  px(ctx, PAL.mid4, 1, 1, 32, 1);
  for (let y = 4; y < d - 4; y += 2) px(ctx, PAL.sh2, 8, y, 18, 1);
  px(ctx, PAL.hi, 1, d - 1, 32, 1);
  return c;
}

function paintMarqueeSide(): HTMLCanvasElement {
  const d = CAB.front + 1 - CAB.back;
  const [c, ctx] = makeCanvas(d, 10);
  px(ctx, PAL.sh2, 0, 0, d, 10);
  px(ctx, PAL.violet3, 0, 2, d, 6);
  return c;
}

function paintPanelTop(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 8);
  px(ctx, PAL.mid4, 0, 0, 32, 8);
  px(ctx, PAL.sh2, 0, 0, 32, 1);
  px(ctx, PAL.mid3, 0, 7, 32, 1);
  px(ctx, PAL.sh3, 5, 3, 4, 3);
  px(ctx, PAL.sh3, 4, 4, 6, 1);
  const btn = (x: number, y: number, col: string) => {
    px(ctx, PAL.sh3, x - 1, y - 1, 4, 4);
    px(ctx, col, x, y, 2, 2);
  };
  btn(16, 2, PAL.red);
  btn(21, 2, PAL.cyan);
  btn(26, 2, PAL.lav);
  btn(16, 5, PAL.red);
  return c;
}

function paintPanelFront(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(32, 4);
  px(ctx, PAL.pillar, 0, 0, 32, 4);
  px(ctx, PAL.hi, 0, 0, 32, 1);
  px(ctx, PAL.sh3, 0, 3, 32, 1);
  return c;
}

function paintPanelSide(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(8, 4);
  px(ctx, PAL.sh2, 0, 0, 8, 4);
  px(ctx, PAL.mid3, 0, 0, 8, 1);
  return c;
}

function paintJoystick(): HTMLCanvasElement {
  const [c, ctx] = makeCanvas(4, 5);
  drawArt(ctx, [".rr.", "rRrr", ".rr.", "..m.", ".kk."], { r: PAL.red, R: PAL.redHot, m: "#8A8AB8", k: PAL.sh3 }, 0, 0);
  return c;
}

function paintAttract(ctx: Ctx, t: number): void {
  const w = 20;
  const h = 15;
  px(ctx, "#0A0B1E", 0, 0, w, h);
  const phase = Math.floor(t * 6);
  for (let y = 0; y < h; y++) {
    const band = (y + phase) % 6;
    if (band === 0) px(ctx, PAL.violet2, 0, y, w, 1);
    else if (band === 1) px(ctx, "#141844", 0, y, w, 1);
  }
  px(ctx, PAL.cyan, 4, 4, 3, 3);
  px(ctx, PAL.hi, 9, 4, 3, 3);
  px(ctx, PAL.red, 14, 4, 3, 3);
  px(ctx, [PAL.cyan, PAL.hi, PAL.red][Math.floor(t * 2) % 3], 4 + (Math.floor(t * 2) % 3) * 5, 8, 3, 1);
  if (Math.floor(t * 2) % 2 === 0) px(ctx, PAL.white, 5, 11, 10, 1);
  px(ctx, "#2A2F7A", 0, 0, w, 1);
}

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export interface Spot {
  x: number;
  z: number;
  dir: "up" | "down" | "left" | "right";
}

export interface Interactable {
  id: string;
  zone: Rect;
  hit: { x0: number; y0: number; x1: number; y1: number };
  stand: Spot;
  lines: string[];
  choice?: [string, string];
  info?: boolean;
}

export interface World {
  root: THREE.Group;
  setShear(k: number): void;
  obstacles: Rect[];
  interactables: Interactable[];
  markVisited(id: string): void;
  setMarkersShown(v: boolean): void;
  selectMesh: THREE.Mesh;
  playerMesh: THREE.Mesh;
  playerTex: THREE.CanvasTexture;
  update(t: number): void;
}

export function buildWorld(playerSheet: HTMLCanvasElement, selectTex: THREE.Texture): World {
  const root = new THREE.Group();
  root.matrixAutoUpdate = false;
  const setShear = (k: number) => {
    root.matrix.set(1, 0, 0, 0, 0, 1, -k, PIVOT_Z * k, 0, 0, 1, 0, 0, 0, 0, 1);
    root.matrixWorldNeedsUpdate = true;
  };
  setShear(1);

  root.add(flat(paintGround(), 0, 0, 0));
  root.add(upright(paintCliff(), 0, -18, SNOW_BOTTOM, false));
  const cliffSide = paintCliffSide(SNOW_BOTTOM - SNOW_TOP);
  const left = side(cliffSide, 0, -18, SNOW_TOP, -1);
  const right = side(cliffSide, W, -18, SNOW_TOP, 1);
  root.add(left, right);

  const trees: [number, number, number, number, boolean][] = [
    [4, 7, 62, 160, false], [17, 7, 62, 160, false], [30, 6, 62, 160, false], [43, 6, 62, 160, false],
    [73, 6, 62, 160, false], [85, 6, 62, 160, false], [97, 5, 62, 160, false], [109, 7, 62, 160, false],
    [119, 6, 62, 160, false], [211, 7, 62, 160, false], [223, 6, 62, 160, false], [237, 6, 62, 160, false],
    [251, 7, 62, 160, false], [263, 6, 62, 160, false],
    [10, 5, 50, 170, true], [36, 5, 46, 170, true], [79, 5, 48, 170, true], [103, 5, 44, 170, true],
    [216, 5, 48, 170, true], [244, 5, 45, 170, true], [257, 5, 40, 170, true], [24, 5, 30, 190, true],
    [92, 5, 28, 190, true], [230, 5, 26, 190, true],
  ];
  trees.forEach(([x, w, z, h, dim], i) => {
    const cv = paintTrunk(w, h, 100 + i, dim);
    root.add(upright(cv, x - 8, 0, z));
  });

  const cab = new THREE.Group();
  cab.add(upright(paintCabFront(), CAB.x0, 0, CAB.front, false));
  const cabSide = paintCabSide();
  cab.add(side(cabSide, CAB.x0, 0, CAB.back, -1));
  cab.add(side(cabSide, CAB.x1, 0, CAB.back, 1));
  const [backCv, backCtx] = makeCanvas(CAB.x1 - CAB.x0, CAB.h);
  px(backCtx, PAL.sh2, 0, 0, backCv.width, backCv.height);
  const back = upright(backCv, CAB.x0, 0, CAB.back, false);
  back.rotation.y = Math.PI;
  cab.add(back);
  cab.add(upright(paintMarqueeFront(), CAB.x0 - 1, CAB.h, CAB.front + 1, false));
  cab.add(flat(paintMarqueeTop(), CAB.x0 - 1, CAB.back, CAB.h + 10));
  const mSide = paintMarqueeSide();
  cab.add(side(mSide, CAB.x0 - 1, CAB.h, CAB.back, -1));
  cab.add(side(mSide, CAB.x1 + 1, CAB.h, CAB.back, 1));
  cab.add(flat(paintPanelTop(), CAB.x0, CAB.front, 22));
  cab.add(upright(paintPanelFront(), CAB.x0, 18, CAB.front + 8, false));
  const pSide = paintPanelSide();
  cab.add(side(pSide, CAB.x0, 18, CAB.front, -1));
  cab.add(side(pSide, CAB.x1, 18, CAB.front, 1));
  cab.add(upright(paintJoystick(), CAB.x0 + 5, 22, CAB.front + 4));

  const [attractCanvas, attractCtx] = makeCanvas(20, 15);
  paintAttract(attractCtx, 0);
  const attractTex = pixelTexture(attractCanvas);
  const sw = SCREEN.x1 - SCREEN.x0;
  const sh = SCREEN.y1 - SCREEN.y0;
  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: attractTex }));
  screenMesh.position.set(SCREEN.x0 + sw / 2, SCREEN.y0 + sh / 2, CAB.front + 0.02);
  cab.add(screenMesh);
  const selectMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(sw, sh),
    new THREE.MeshBasicMaterial({ map: selectTex, transparent: true, opacity: 0, depthWrite: false }),
  );
  selectMesh.position.set(SCREEN.x0 + sw / 2, SCREEN.y0 + sh / 2, CAB.front + 0.04);
  selectMesh.renderOrder = 2;
  cab.add(selectMesh);
  root.add(cab);

  root.add(upright(paintCyanCrystals(), 28, 0, 118));
  root.add(upright(paintVioletCrystals(), 260, 0, 96));
  root.add(upright(paintSign(), 116, 0, 104));
  root.add(upright(paintRock(), 64, 0, 204));
  root.add(upright(paintRock(), 238, 0, 186));

  const brazierCanvases = [paintBrazier(0), paintBrazier(1)];
  const brazierFrames = brazierCanvases.map(pixelTexture);
  const brazier = upright(brazierCanvases[0], 189, 0, 104);
  const brazierMat = brazier.material as THREE.MeshBasicMaterial;
  brazierMat.map = brazierFrames[0];
  root.add(brazier);
  const sparkCanvases = [paintSparkle(0), paintSparkle(1)];
  const sparkFrames = sparkCanvases.map(pixelTexture);
  const sparkle = upright(sparkCanvases[0], 285, 3, 196);
  const sparkleMat = sparkle.material as THREE.MeshBasicMaterial;
  sparkleMat.map = sparkFrames[0];
  root.add(sparkle);

  const playerTex = pixelTexture(playerSheet);
  playerTex.repeat.set(1 / 3, 1 / 4);
  const playerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 22),
    new THREE.MeshBasicMaterial({ map: playerTex, alphaTest: 0.5, side: THREE.DoubleSide }),
  );
  root.add(playerMesh);

  const obstacles: Rect[] = [
    { x0: CAB.x0 - 3, x1: CAB.x1 + 3, z0: CAB.back - 4, z1: CAB.front + 10 },
    { x0: 28, x1: 54, z0: 110, z1: 120 },
    { x0: 260, x1: 286, z0: 88, z1: 98 },
    { x0: 189, x1: 201, z0: 98, z1: 106 },
    { x0: 122, x1: 128, z0: 98, z1: 106 },
    { x0: 64, x1: 78, z0: 198, z1: 206 },
    { x0: 238, x1: 252, z0: 180, z1: 188 },
    { x0: 287, x1: 294, z0: 192, z1: 198 },
  ];

  const card = (x0: number, z: number, w: number, h: number, y = 0) => ({ x0: x0 - 3, x1: x0 + w + 3, y0: z - y - h - 3, y1: z - y + 3 });
  const interactables: Interactable[] = [
    {
      id: "cabinet",
      zone: { x0: CAB.x0 - 4, x1: CAB.x1 + 4, z0: CAB.back - 6, z1: CAB.front + 16 },
      hit: { x0: CAB.x0 - 4, x1: CAB.x1 + 4, y0: 26, y1: 112 },
      stand: { x: 160, z: 118, dir: "up" },
      lines: ["* An old arcade cabinet. The screen is humming.", "* There's already a coin in the slot.\n* Play?"],
      choice: ["Play", "Not yet"],
    },
    {
      id: "rock",
      info: true,
      zone: { x0: 60, x1: 82, z0: 194, z1: 212 },
      hit: card(64, 204, 14, 9),
      stand: { x: 56, z: 204, dir: "right" },
      lines: ["* A rock with notes carved under its snow hat.\n* Recall-Seed: a C#/.NET MCP server with\n  19 tools for career evidence and\n  interview practice."],
    },
    {
      id: "cyan",
      info: true,
      zone: { x0: 24, x1: 58, z0: 104, z1: 126 },
      hit: card(28, 118, 26, 30),
      stand: { x: 41, z: 128, dir: "up" },
      lines: ["* The crystal flickers like live telemetry.\n* LSU Formula SAE data lead: two cars, two\n  logger formats, one pipeline into\n  TimescaleDB and Power BI."],
    },
    {
      id: "sign",
      info: true,
      zone: { x0: 112, x1: 136, z0: 92, z1: 112 },
      hit: card(116, 104, 18, 20),
      stand: { x: 125, z: 114, dir: "up" },
      lines: [
        "* (The sign reads:)\n  BRANDON RANDLE - CS + Math @ LSU.\n  Data engineering. Backend systems.",
        "* Started in FRC robotics. Reached Worlds.\n* Now: open to a Summer 2027 internship.",
      ],
    },
    {
      id: "brazier",
      info: true,
      zone: { x0: 184, x1: 206, z0: 92, z1: 112 },
      hit: card(189, 104, 12, 22),
      stand: { x: 195, z: 114, dir: "up" },
      lines: ["* The coals glow like a pack under load.\n* In 84-cell race logs, cell 43 stood out\n  one session before it fell to about 0 V."],
    },
    {
      id: "violet",
      info: true,
      zone: { x0: 256, x1: 290, z0: 82, z1: 104 },
      hit: card(260, 96, 26, 26),
      stand: { x: 273, z: 106, dir: "up" },
      lines: ["* Violet shards, tuned for speed.\n* Peekbar: traced slow tab switching with\n  ETW, rebuilt the path in C++.\n  Median 539 ms -> 95 ms."],
    },
    {
      id: "sparkle",
      zone: { x0: 280, x1: 300, z0: 184, z1: 204 },
      hit: card(285, 196, 11, 11, 3),
      stand: { x: 276, z: 196, dir: "right" },
      lines: ["* A tiny star, blinking in time with the cabinet.", "* (Progress noted. Probably.)"],
    },
    {
      id: "rock2",
      zone: { x0: 234, x1: 256, z0: 176, z1: 194 },
      hit: card(238, 186, 14, 9),
      stand: { x: 230, z: 186, dir: "right" },
      lines: ["* Another rock. Same hat. No notes."],
    },
  ];

  const markerCanvas = paintMarker();
  const markerGeo = new THREE.PlaneGeometry(markerCanvas.width, markerCanvas.height);
  const markerMat = new THREE.MeshBasicMaterial({ map: pixelTexture(markerCanvas), alphaTest: 0.5, side: THREE.DoubleSide });
  const markerTops: Record<string, [number, number, number]> = {
    rock: [71, 204, 11],
    cyan: [41, 118, 32],
    sign: [125, 104, 22],
    brazier: [195, 104, 24],
    violet: [273, 96, 28],
  };
  const markers = new Map<string, THREE.Mesh>();
  for (const [id, [x, z, y]] of Object.entries(markerTops)) {
    const m = new THREE.Mesh(markerGeo, markerMat);
    m.position.set(x + 0.5, y + markerCanvas.height / 2, z + 1);
    m.userData.baseY = m.position.y;
    root.add(m);
    markers.set(id, m);
  }
  const seen = new Set<string>();
  let markersShown = true;
  const refreshMarkers = () => {
    for (const [id, m] of markers) m.visible = markersShown && !seen.has(id);
  };
  const markVisited = (id: string) => {
    seen.add(id);
    refreshMarkers();
  };
  const setMarkersShown = (v: boolean) => {
    markersShown = v;
    refreshMarkers();
  };

  let lastAttract = -1;
  const update = (t: number) => {
    const step = Math.floor(t * 6);
    if (step !== lastAttract) {
      lastAttract = step;
      paintAttract(attractCtx, t);
      attractTex.needsUpdate = true;
    }
    brazierMat.map = brazierFrames[Math.floor(t * 5) % 2];
    sparkleMat.map = sparkFrames[Math.floor(t * 2.2) % 2];
    const bob = Math.floor(t * 3) % 2;
    for (const m of markers.values()) m.position.y = m.userData.baseY + bob;
  };

  return { root, setShear, obstacles, interactables, markVisited, setMarkersShown, selectMesh, playerMesh, playerTex, update };
}
