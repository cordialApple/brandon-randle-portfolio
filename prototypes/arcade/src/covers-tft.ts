import { CLEAR, COVER_H, COVER_W, blit, drawAutobattlerCover, drawText, fillRect, hash2, makeSprite, makeSurface, put, strokeRect } from "./screen";
import type { Surface } from "./screen";

type Draw = (s: Surface, f: number) => void;
type Ink = number | null;
type HexShape = { w: number; h: number; pitchY: number; m: Uint8Array };

const SHAPES = new Map<string, HexShape>();

function hexShape(hw: number, side: number): HexShape {
  const key = `${hw},${side}`;
  const hit = SHAPES.get(key);
  if (hit) return hit;
  const caps: number[] = [];
  for (let r = 0; 2 * r < hw; r++) caps.push(2 * r);
  const half = [...caps, ...Array<number>(side).fill(hw), ...[...caps].reverse()];
  const w = hw * 2 + 1;
  const h = half.length;
  const inside = (x: number, y: number) => y >= 0 && y < h && Math.abs(x - hw) <= half[y];
  const m = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const rim = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1);
      m[y * w + x] = rim ? 2 : 1;
    }
  }
  const shape = { w, h, pitchY: caps.length + side - 1, m };
  SHAPES.set(key, shape);
  return shape;
}

function drawHex(s: Surface, sh: HexShape, x: number, y: number, fill: Ink, edge: Ink): void {
  for (let yy = 0; yy < sh.h; yy++) {
    for (let xx = 0; xx < sh.w; xx++) {
      const k = sh.m[yy * sh.w + xx];
      if (k === 0) continue;
      const c = k === 1 ? fill : edge;
      if (c !== null) put(s, x + xx, y + yy, c);
    }
  }
}

type HexCell = { row: number; col: number; x: number; y: number; cx: number; cy: number };

function hexAt(sh: HexShape, ox: number, oy: number, row: number, col: number): HexCell {
  const pitchX = sh.w - 1;
  const x = ox + col * pitchX + (row & 1 ? pitchX >> 1 : 0);
  const y = oy + row * sh.pitchY;
  return { row, col, x, y, cx: x + (sh.w >> 1), cy: y + (sh.h >> 1) };
}

function eachHex(sh: HexShape, ox: number, oy: number, rows: number, cols: number, cb: (c: HexCell) => void): void {
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) cb(hexAt(sh, ox, oy, row, col));
  }
}

function drawBoard(s: Surface, sh: HexShape, ox: number, oy: number, rows: number, cols: number, slab: readonly number[], skin: (c: HexCell) => readonly [Ink, Ink]): void {
  slab.forEach((ink, i) => eachHex(sh, ox, oy + slab.length - i, rows, cols, (c) => drawHex(s, sh, c.x, c.y, ink, ink)));
  eachHex(sh, ox, oy, rows, cols, (c) => drawHex(s, sh, c.x, c.y, ...skin(c)));
}

function hexCenter(sh: HexShape, ox: number, oy: number, row: number, col: number): [number, number] {
  const c = hexAt(sh, ox, oy, row, col);
  return [c.cx, c.cy];
}

function fillEllipse(s: Surface, cx: number, cy: number, rx: number, ry: number, ink: (nx: number, ny: number, r2: number) => number): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const nx = (x + 0.5 - cx) / rx;
      const ny = (y + 0.5 - cy) / ry;
      const r2 = nx * nx + ny * ny;
      if (r2 <= 1) put(s, x, y, ink(nx, ny, r2));
    }
  }
}

function outline(src: Surface, ink: number): Surface {
  const s = makeSurface(src.w + 2, src.h + 2);
  blit(s, src, 1, 1);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < s.w && y < s.h && s.px[y * s.w + x] !== CLEAR && s.px[y * s.w + x] !== ink;
  const out = s.px.slice();
  for (let y = 0; y < s.h; y++) {
    for (let x = 0; x < s.w; x++) {
      if (s.px[y * s.w + x] !== CLEAR) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) out[y * s.w + x] = ink;
    }
  }
  s.px.set(out);
  return s;
}

const SMALL_BODY = [
  "..KKKKKK..",
  ".KHHHHHHK.",
  "KHhHHHHHHK",
  "KHHHHHHHHK",
  "KHFFFFFFHK",
  "KFKFFFFKFK",
  "KFKFFFFKFK",
  ".KFFFFFFK.",
  ".KKKKKKKK.",
  "KBBBTTBBBK",
  ".KBBTTBBK.",
  ".KKK..KKK.",
];

const TOPS = {
  plume: ["....KK....", "...KTTK..."],
  horns: [".KK....KK.", ".KWK..KWK."],
  hat: ["....KK....", "...KHHK..."],
  ears: ["..........", ".KK....KK."],
  none: ["..........", ".........."],
} as const;

type UnitLook = { top: keyof typeof TOPS; H: number; T: number; cost: number };

const LOOK = {
  pilgrim: { top: "none", H: 0x10, T: 0x28, cost: 0 },
  sprout: { top: "ears", H: 0x1a, T: 0x28, cost: 1 },
  lancer: { top: "plume", H: 0x11, T: 0x28, cost: 2 },
  mage: { top: "hat", H: 0x13, T: 0x28, cost: 3 },
  golden: { top: "plume", H: 0x28, T: 0x30, cost: 4 },
  brute: { top: "horns", H: 0x14, T: 0x28, cost: 3 },
  imp: { top: "ears", H: 0x14, T: 0x28, cost: 1 },
} as const satisfies Record<string, UnitLook>;

type LookId = keyof typeof LOOK;

function smallUnit(u: UnitLook): Surface {
  return makeSprite([...TOPS[u.top], ...SMALL_BODY], { K: 0x0f, F: 0x36, W: 0x30, h: 0x30, H: u.H, B: 0x03, T: u.T });
}

function buildHero(): Surface {
  const s = makeSurface(30, 32);
  const cx = 13;
  const cy = 11;
  fillRect(s, 24, 4, 1, 20, 0x2c);
  fillRect(s, 25, 1, 1, 23, 0x30);
  fillRect(s, 26, 4, 1, 20, 0x1c);
  put(s, 24, 3, 0x2c);
  put(s, 26, 3, 0x1c);
  fillEllipse(s, cx + 0.5, cy + 0.5, 10.5, 9.5, (nx, ny, r2) => {
    if (r2 > 0.5 && nx + ny < -0.7) return 0x23;
    if (r2 > 0.62 && nx * 0.8 + ny * 0.6 > 0.55) return 0x03;
    return 0x13;
  });
  fillEllipse(s, cx + 0.5, cy + 4, 7.5, 5, () => 0x36);
  fillRect(s, cx - 7, cy - 1, 15, 2, 0x28);
  for (const ex of [cx - 4, cx + 3]) {
    fillRect(s, ex, cy + 2, 2, 4, 0x0f);
    put(s, ex, cy + 2, 0x30);
  }
  fillRect(s, cx - 1, 0, 3, 3, 0x28);
  put(s, cx, 0, 0x30);
  fillRect(s, cx - 6, 20, 13, 1, 0x0f);
  fillRect(s, cx - 6, 21, 13, 6, 0x13);
  fillRect(s, cx - 6, 21, 2, 5, 0x23);
  fillRect(s, cx - 6, 25, 13, 1, 0x28);
  fillRect(s, cx - 9, 22, 3, 2, 0x13);
  fillRect(s, cx - 9, 24, 2, 2, 0x36);
  fillRect(s, cx + 7, 22, 3, 2, 0x13);
  fillRect(s, 21, 24, 9, 1, 0x28);
  fillRect(s, 22, 25, 7, 1, 0x18);
  fillRect(s, 23, 26, 4, 2, 0x36);
  put(s, 25, 28, 0x28);
  fillRect(s, cx - 5, 27, 4, 3, 0x03);
  fillRect(s, cx + 2, 27, 4, 3, 0x03);
  return outline(s, 0x0f);
}

const CRITTER_EYES = [14, 19] as const;
const CRITTER_EYE_Y = 10;

function buildCritter(): Surface {
  const s = makeSurface(25, 23);
  const cx = 12.5;
  const cy = 14;
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x <= y; x++) {
      const ink = y - x < 2 && y > 1 ? 0x13 : 0x23;
      put(s, 3 + x, 3 + y, ink);
      put(s, 21 - x, 3 + y, ink);
    }
  }
  fillEllipse(s, cx, cy, 10, 8.5, (nx, ny, r2) => {
    if (r2 > 0.45 && nx + ny < -0.75) return 0x33;
    if (r2 > 0.55 && nx * 0.5 + ny > 0.6) return 0x13;
    return 0x23;
  });
  fillEllipse(s, cx + 1.5, cy + 4, 5, 3, () => 0x33);
  put(s, 12, 0, 0x30);
  fillRect(s, 11, 1, 1, 3, 0x30);
  fillRect(s, 12, 1, 1, 4, 0x2c);
  fillRect(s, 13, 1, 1, 3, 0x1c);
  return outline(s, 0x0f);
}

const COIN_ROWS = ["..KKK..", ".KyyYK.", "KyYYYoK", "KYYYYoK", "KYYYYoK", ".KYooK.", "..KKK.."];

type Assets = {
  small: Record<LookId, Surface>;
  hex7: HexShape;
  hex18: HexShape;
  ring18: HexShape;
  hero: Surface;
  critter: Surface;
  coin: Surface;
};

let ASSETS: Assets | null = null;

function assets(): Assets {
  if (ASSETS) return ASSETS;
  const small = {} as Record<LookId, Surface>;
  for (const id of Object.keys(LOOK) as LookId[]) small[id] = smallUnit(LOOK[id]);
  ASSETS = {
    small,
    hex7: hexShape(7, 5),
    hex18: hexShape(18, 11),
    ring18: hexShape(14, 7),
    hero: buildHero(),
    critter: buildCritter(),
    coin: makeSprite(COIN_ROWS, { K: 0x0f, Y: 0x28, y: 0x30, o: 0x18 }),
  };
  return ASSETS;
}

const tick = (f: number, period: number): number => (f > 0 ? Math.floor(f / period) : 0);
const idleLift = (f: number, i: number): number => (tick(f, 16) + i) & 1;

function hpBar(s: Surface, x: number, y: number, w: number, frac: number, ink: number): void {
  fillRect(s, x, y, w, 4, 0x0f);
  fillRect(s, x + 1, y + 1, w - 2, 2, 0x02);
  fillRect(s, x + 1, y + 1, Math.max(0, Math.round((w - 2) * frac)), 2, ink);
}

function standUnit(s: Surface, spr: Surface, cx: number, cy: number, lift: number): number {
  const top = cy + 2 - spr.h - lift;
  blit(s, spr, cx - (spr.w >> 1), top);
  return top;
}

function drawStarRow(s: Surface, cx: number, y: number, lit: number): void {
  for (let i = 0; i < 3; i++) {
    const x = cx - 12 + i * 9;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (ox || oy) drawText(s, "★", x + ox, y + oy, 0x0f);
    drawText(s, "★", x + 1, y + 1, 0x18);
    drawText(s, "★", x, y, i === lit ? 0x30 : 0x28);
  }
}

const COST_INK = [0x10, 0x1a, 0x11, 0x14, 0x28] as const;
const SHOPS: ReadonlyArray<readonly LookId[]> = [
  ["pilgrim", "sprout", "lancer", "mage", "golden"],
  ["sprout", "pilgrim", "mage", "lancer", "pilgrim"],
  ["lancer", "golden", "pilgrim", "sprout", "mage"],
];

function drawShopCover(s: Surface, f: number): void {
  const a = assets();
  const sh = a.hex7;
  fillRect(s, 0, 0, COVER_W, COVER_H, 0x0f);
  eachHex(sh, -4, 4, 5, 6, (c) => drawHex(s, sh, c.x, c.y, c.row < 2 ? 0x0f : 0x02, c.row < 2 ? 0x02 : 0x03));
  const board: ReadonlyArray<readonly [LookId, number, number, number]> = [
    ["lancer", 2, 1, 1],
    ["mage", 3, 3, 0.6],
  ];
  board.forEach(([look, row, col, hp], i) => {
    const [cx, cy] = hexCenter(sh, -4, 4, row, col);
    const top = standUnit(s, a.small[look], cx, cy, idleLift(f, i));
    hpBar(s, cx - 6, top - 5, 12, hp, 0x2a);
  });

  const roll = tick(f, 96) % SHOPS.length;
  fillRect(s, 1, 51, 70, 44, 0x0f);
  fillRect(s, 1, 51, 70, 1, 0x13);
  const label = String(50 - 2 * roll);
  const gx = 36 - ((a.coin.w + 3 + label.length * 8 - 1) >> 1);
  blit(s, a.coin, gx, 55);
  drawText(s, label, gx + a.coin.w + 3, 55, 0x28);

  SHOPS[roll].forEach((look, i) => {
    const x = 2 + i * 14;
    const y = 66;
    const ink = COST_INK[LOOK[look].cost];
    fillRect(s, x, y, 12, 27, ink);
    fillRect(s, x + 1, y + 1, 10, 19, 0x02);
    fillRect(s, x + 1, y + 1, 10, 4, 0x03);
    blit(s, a.small[look], x + 1, y + 5);
    fillRect(s, x + 1, y + 20, 10, 1, 0x0f);
    fillRect(s, x + 3, y + 23, 6, 1, 0x0f);
  });
  strokeRect(s, 0, 0, COVER_W, COVER_H, 0x23);
}

function drawThreeStarCover(s: Surface, f: number): void {
  const a = assets();
  const sh = a.hex18;
  fillRect(s, 0, 0, COVER_W, COVER_H, 0x0f);
  const hx = 36 - (sh.w >> 1);
  const hy = 62;
  const ox = hx - (sh.w - 1);
  const oy = hy - 3 * sh.pitchY;
  eachHex(sh, ox, oy, 5, 3, (c) => {
    const d = Math.hypot(c.cx - 36, (c.cy - (hy + 14)) * 1.4);
    if (d > 60) return;
    drawHex(s, sh, c.x, c.y, d < 40 ? 0x02 : null, d < 40 ? 0x03 : 0x02);
  });
  const pulse = f > 0 && (tick(f, 10) & 3) === 0;
  drawHex(s, sh, hx, hy, 0x0c, pulse ? 0x30 : 0x2c);
  drawHex(s, a.ring18, hx + 4, hy + 4, null, 0x1c);
  for (let i = 0; i < 3; i++) {
    const g = f + i * 37;
    const t = f > 0 ? g % 90 : i * 30;
    const px = hx + 8 + Math.floor(hash2(i, Math.floor(g / 90)) * 21);
    const py = hy + 10 - Math.floor(t / 4);
    if (py > 30) put(s, px, py, t < 60 ? 0x2c : 0x1c);
  }
  const bob = tick(f, 20) & 1;
  const feet = hy + (sh.h >> 1) + 2;
  fillRect(s, 30, feet - 1, 12, 1, 0x0f);
  fillRect(s, 28, feet, 16, 1, 0x0f);
  const top = feet + 2 - a.hero.h - bob;
  blit(s, a.hero, 36 - 14, top);
  const step = tick(f, 8) % 8;
  const lit = f > 0 && step < 3 ? step : -1;
  drawStarRow(s, 36, top - 21, lit);
  hpBar(s, 21, top - 10, 30, 1, 0x2a);
  fillRect(s, 22, top - 7, 28, 2, 0x0f);
  fillRect(s, 22, top - 7, 14 + (tick(f, 6) % 15), 1, 0x2c);
  strokeRect(s, 0, 0, COVER_W, COVER_H, 0x23);
}

type Fighter = { look: LookId; row: number; col: number; ally: boolean; hp: number };
const DUEL: readonly Fighter[] = [
  { look: "imp", row: 1, col: 1, ally: false, hp: 0.9 },
  { look: "brute", row: 2, col: 3, ally: false, hp: 0.6 },
  { look: "lancer", row: 5, col: 2, ally: true, hp: 1 },
  { look: "mage", row: 6, col: 0, ally: true, hp: 0.5 },
];
const DUEL_OX = 3;
const DUEL_OY = 12;
const DUEL_CYCLE = 120;
const DUEL_FLIGHT = 30;

function drawDuelCover(s: Surface, f: number): void {
  const a = assets();
  const sh = a.hex7;
  fillRect(s, 0, 0, COVER_W, COVER_H, 0x0f);
  drawBoard(s, sh, DUEL_OX, DUEL_OY, 8, 4, [0x0f, 0x02, 0x02], (c) => (c.row >= 4 ? [0x03, 0x13] : [0x02, 0x03]));

  const t = f > 0 ? f % DUEL_CYCLE : 18;
  const hits = f > 0 ? Math.floor(f / DUEL_CYCLE) % 5 : 1;
  const [x0, sy] = hexCenter(sh, DUEL_OX, DUEL_OY, 5, 2);
  const [x1, ty] = hexCenter(sh, DUEL_OX, DUEL_OY, 1, 1);
  const hit = t >= DUEL_FLIGHT;

  DUEL.forEach((u, i) => {
    const [cx, cy] = hexCenter(sh, DUEL_OX, DUEL_OY, u.row, u.col);
    fillRect(s, cx - 4, cy + 2, 8, 1, 0x0f);
    const top = standUnit(s, a.small[u.look], cx, cy, idleLift(f, i));
    const target = i === 0;
    if (target && hit && t < DUEL_FLIGHT + 6) fillRect(s, cx - 3, top + 7, 6, 3, 0x30);
    const hp = target ? Math.max(0.2, u.hp - 0.14 * (hits + (hit ? 1 : 0))) : u.hp;
    hpBar(s, cx - 6, top - 5, 12, hp, u.ally ? 0x2a : 0x16);
  });

  const y0 = sy - 8;
  const y1 = ty - 6;
  if (!hit) {
    const p = t / DUEL_FLIGHT;
    for (let k = 9; k >= 0; k--) {
      const q = p - k * 0.04;
      if (q < 0) continue;
      const x = Math.round(x0 + (x1 - x0) * q);
      const y = Math.round(y0 + (y1 - y0) * q);
      const size = k < 3 ? 3 : 2;
      fillRect(s, x - 1, y - 1, size, size, k < 3 ? 0x30 : 0x2c);
    }
  } else if (t < DUEL_FLIGHT + 12) {
    const r = 2 + ((t - DUEL_FLIGHT) >> 2);
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) fillRect(s, x1 + dx * r, y1 + dy * r, 2, 2, 0x30);
  }
  strokeRect(s, 0, 0, COVER_W, COVER_H, 0x23);
}

function drawTacticianCover(s: Surface, f: number): void {
  const a = assets();
  const sh = a.hex7;
  fillRect(s, 0, 0, COVER_W, COVER_H, 0x0f);
  for (let i = 0; i < 9; i++) {
    const x = 2 + Math.floor(hash2(i, 21) * 68);
    const y = 2 + Math.floor(hash2(i, 9) * 90);
    const tw = f > 0 && ((f >> 3) + i * 3) % 11 === 0;
    put(s, x, y, tw ? 0x30 : 0x03);
  }
  const bx = 20;
  const by = 10;
  drawBoard(s, sh, bx, by, 4, 3, [0x0f, 0x02, 0x02, 0x03], () => [0x03, 0x23]);
  const units: ReadonlyArray<readonly [LookId, number, number]> = [
    ["lancer", 1, 1],
    ["mage", 2, 0],
  ];
  units.forEach(([look, row, col], i) => {
    const [cx, cy] = hexCenter(sh, bx, by, row, col);
    standUnit(s, a.small[look], cx, cy, idleLift(f, i));
  });

  const bob = tick(f, 24) & 1;
  const px = 19;
  const py = 80 - bob;
  fillEllipse(s, px, py + 4, 15.5, 4, (_nx, ny) => (ny < -0.4 ? 0x33 : 0x23));
  for (let y = 0; y < 4; y++) {
    const hw = 13 - y * 4;
    fillRect(s, px - hw, py + 8 + y, hw * 2, 1, y === 0 ? 0x13 : 0x03);
  }
  fillRect(s, px - 15, py + 6, 31, 2, 0x13);
  for (let i = 0; i < 3; i++) {
    const t = f > 0 ? (f + i * 20) % 60 : i * 20;
    put(s, px - 6 + i * 6, py + 12 + (t >> 4), t < 30 ? 0x2c : 0x1c);
  }
  const c = a.critter;
  const cx0 = px - (c.w >> 1);
  const cy0 = py + 5 - c.h;
  blit(s, c, cx0, cy0);
  const blink = f > 0 && f % 150 < 6;
  for (const ex of CRITTER_EYES) {
    const x = cx0 + 1 + ex;
    const y = cy0 + 1 + CRITTER_EYE_Y;
    if (blink) fillRect(s, x, y + 2, 2, 1, 0x0f);
    else {
      fillRect(s, x, y, 2, 4, 0x0f);
      put(s, x + 1, y, 0x30);
    }
  }
  strokeRect(s, 0, 0, COVER_W, COVER_H, 0x23);
}

export type TftVariant = "orig" | "a" | "b" | "c" | "d";

export const TFT_VARIANTS: Readonly<Record<TftVariant, Draw>> = {
  orig: drawAutobattlerCover,
  a: drawShopCover,
  b: drawThreeStarCover,
  c: drawDuelCover,
  d: drawTacticianCover,
};

export const TFT_LABEL: Readonly<Record<TftVariant, string>> = {
  orig: "ORIG",
  a: "A SHOP",
  b: "B 3-STAR",
  c: "C DUEL",
  d: "D TACTICIAN",
};

const DEFAULT_VARIANT: TftVariant = "a";
let chosen: Draw | null = null;

export function drawTftCover(s: Surface, f: number): void {
  if (!chosen) {
    const q = typeof location === "undefined" ? null : new URLSearchParams(location.search).get("tft");
    chosen = TFT_VARIANTS[q !== null && q in TFT_VARIANTS ? (q as TftVariant) : DEFAULT_VARIANT];
  }
  chosen(s, f);
}
