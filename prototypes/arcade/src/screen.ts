import * as THREE from "three";
import { GAMES, NES_H, NES_W } from "./contracts";
import type { GameId, ScreenState, ScreenSystem } from "./contracts";
import { mulberry32 } from "./random";
import { drawTftCover } from "./covers-tft";

export const FRAME_HZ = 60;
export const BLINK_FRAMES = 32;
export const LAUNCH_FRAMES = 36;
export const LAUNCH_MS = (LAUNCH_FRAMES / FRAME_HZ) * 1000;

const STEP = 1 / FRAME_HZ;
export const CLEAR = 0xff;

const NES_RGB: Readonly<Record<number, number>> = {
  0x00: 0x7c7c7c, 0x01: 0x0000fc, 0x02: 0x0000bc, 0x03: 0x4428bc, 0x04: 0x940084, 0x05: 0xa80020, 0x06: 0xa81000,
  0x07: 0x881400, 0x08: 0x503000, 0x09: 0x007800, 0x0a: 0x006800, 0x0b: 0x005800, 0x0c: 0x004058, 0x0f: 0x000000,
  0x10: 0xbcbcbc, 0x11: 0x0078f8, 0x12: 0x0058f8, 0x13: 0x6844fc, 0x14: 0xd800cc, 0x15: 0xe40058, 0x16: 0xf83800,
  0x17: 0xe45c10, 0x18: 0xac7c00, 0x19: 0x00b800, 0x1a: 0x00a800, 0x1b: 0x00a844, 0x1c: 0x008888,
  0x20: 0xf8f8f8, 0x21: 0x3cbcfc, 0x22: 0x6888fc, 0x23: 0x9878f8, 0x24: 0xf878f8, 0x25: 0xf85898, 0x26: 0xf87858,
  0x27: 0xfca044, 0x28: 0xf8b800, 0x29: 0xb8f818, 0x2a: 0x58d854, 0x2b: 0x58f898, 0x2c: 0x00e8d8, 0x2d: 0x787878,
  0x30: 0xfcfcfc, 0x31: 0xa4e4fc, 0x32: 0xb8b8f8, 0x33: 0xd8b8f8, 0x34: 0xf8b8f8, 0x35: 0xf8a4c0, 0x36: 0xf0d0b0,
  0x37: 0xfce0a8, 0x38: 0xf8d878, 0x39: 0xd8f878, 0x3a: 0xb8f8b8, 0x3b: 0xb8f8d8, 0x3c: 0x00fcfc, 0x3d: 0xf8d8f8,
};

export const PACKED = new Uint32Array(256);
const LINEAR = new Float32Array(256 * 3);

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

for (const [key, rgb] of Object.entries(NES_RGB)) {
  const i = Number(key);
  const r = (rgb >> 16) & 255;
  const g = (rgb >> 8) & 255;
  const b = rgb & 255;
  PACKED[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  LINEAR[i * 3] = srgbToLinear(r / 255);
  LINEAR[i * 3 + 1] = srgbToLinear(g / 255);
  LINEAR[i * 3 + 2] = srgbToLinear(b / 255);
}

function brighter(i: number): number {
  if (i === 0x0f) return 0x00;
  if (i === 0x2d) return 0x10;
  if (i >= 0x30) return 0x30;
  return i + 0x10;
}

function darker(i: number): number {
  if (i === 0x0f) return 0x0f;
  if (i === 0x2d) return 0x00;
  if (i === 0x3d) return 0x2d;
  if (i < 0x10) return 0x0f;
  return i - 0x10;
}

function buildLuts(step: (i: number) => number): Uint8Array[] {
  const luts: Uint8Array[] = [];
  for (let n = 0; n <= 4; n++) {
    const lut = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      let v = i;
      if (NES_RGB[i] !== undefined) for (let k = 0; k < n; k++) v = step(v);
      lut[i] = v;
    }
    luts.push(lut);
  }
  return luts;
}

const BRIGHT = buildLuts(brighter);
const DARK = buildLuts(darker);
const IDENTITY = BRIGHT[0];

export type Surface = { w: number; h: number; px: Uint8Array };

export function makeSurface(w: number, h: number, fill = CLEAR): Surface {
  const px = new Uint8Array(w * h);
  px.fill(fill);
  return { w, h, px };
}

export function put(s: Surface, x: number, y: number, c: number): void {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
  s.px[y * s.w + x] = c;
}

export function fillRect(s: Surface, x: number, y: number, w: number, h: number, c: number): void {
  const x0 = Math.max(0, x);
  const x1 = Math.min(s.w, x + w);
  const y0 = Math.max(0, y);
  const y1 = Math.min(s.h, y + h);
  if (x1 <= x0) return;
  for (let yy = y0; yy < y1; yy++) s.px.fill(c, yy * s.w + x0, yy * s.w + x1);
}

export function strokeRect(s: Surface, x: number, y: number, w: number, h: number, c: number, t = 1): void {
  fillRect(s, x, y, w, t, c);
  fillRect(s, x, y + h - t, w, t, c);
  fillRect(s, x, y + t, t, h - 2 * t, c);
  fillRect(s, x + w - t, y + t, t, h - 2 * t, c);
}

export function makeSprite(rows: readonly string[], key: Readonly<Record<string, number>>): Surface {
  const w = Math.max(...rows.map((r) => r.length));
  const s = makeSurface(w, rows.length);
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const c = key[row[x]];
      if (c !== undefined) s.px[y * w + x] = c;
    }
  });
  return s;
}

export function blit(dst: Surface, src: Surface, dx: number, dy: number, scale = 1): void {
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const c = src.px[y * src.w + x];
      if (c === CLEAR) continue;
      if (scale === 1) put(dst, dx + x, dy + y, c);
      else fillRect(dst, dx + x * scale, dy + y * scale, scale, scale, c);
    }
  }
}

export function hash2(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const mod = (a: number, n: number): number => ((a % n) + n) % n;

const GLYPHS: Readonly<Record<string, string>> = {
  A: "..XXX.. .XX.XX. XX...XX XX...XX XXXXXXX XX...XX XX...XX",
  B: "XXXXXX. XX...XX XX...XX XXXXXX. XX...XX XX...XX XXXXXX.",
  C: "..XXXX. .XX..XX XX..... XX..... XX..... .XX..XX ..XXXX.",
  D: "XXXXX.. XX..XX. XX...XX XX...XX XX...XX XX..XX. XXXXX..",
  E: "XXXXXXX XX..... XX..... XXXXXX. XX..... XX..... XXXXXXX",
  F: "XXXXXXX XX..... XX..... XXXXXX. XX..... XX..... XX.....",
  G: "..XXXXX .XX.... XX..... XX..XXX XX...XX .XX..XX ..XXXXX",
  H: "XX...XX XX...XX XX...XX XXXXXXX XX...XX XX...XX XX...XX",
  I: "XXXXXX. ..XX... ..XX... ..XX... ..XX... ..XX... XXXXXX.",
  J: "....XXX .....XX .....XX .....XX XX...XX XX...XX .XXXXX.",
  K: "XX...XX XX..XX. XX.XX.. XXXX... XXXXX.. XX..XX. XX...XX",
  L: "XX..... XX..... XX..... XX..... XX..... XX..... XXXXXXX",
  M: "XX...XX XXX.XXX XXXXXXX XX.X.XX XX...XX XX...XX XX...XX",
  N: "XX...XX XXX..XX XXXX.XX XX.XXXX XX..XXX XX...XX XX...XX",
  O: ".XXXXX. XX...XX XX...XX XX...XX XX...XX XX...XX .XXXXX.",
  P: "XXXXXX. XX...XX XX...XX XX...XX XXXXXX. XX..... XX.....",
  Q: ".XXXXX. XX...XX XX...XX XX...XX XX.XXXX XX..XX. .XXXX.X",
  R: "XXXXXX. XX...XX XX...XX XX..XXX XXXXX.. XX.XXX. XX..XXX",
  S: ".XXXXX. XX...XX XX..... .XXXXX. .....XX XX...XX .XXXXX.",
  T: "XXXXXX. ..XX... ..XX... ..XX... ..XX... ..XX... ..XX...",
  U: "XX...XX XX...XX XX...XX XX...XX XX...XX XX...XX .XXXXX.",
  V: "XX...XX XX...XX XX...XX XXX.XXX .XXXXX. ..XXX.. ...X...",
  W: "XX...XX XX...XX XX...XX XX.X.XX XXXXXXX XXX.XXX XX...XX",
  X: "XX...XX XXX.XXX .XXXXX. ..XXX.. .XXXXX. XXX.XXX XX...XX",
  Y: "XX..XX. XX..XX. XX..XX. .XXXX.. ..XX... ..XX... ..XX...",
  Z: "XXXXXXX ....XXX ...XXX. ..XXX.. .XXX... XXX.... XXXXXXX",
  "0": ".XXXXX. XX...XX XX..XXX XX.X.XX XXX..XX XX...XX .XXXXX.",
  "1": "..XX... .XXX... ..XX... ..XX... ..XX... ..XX... XXXXXX.",
  "2": ".XXXXX. XX...XX .....XX ...XXX. .XXX... XX..... XXXXXXX",
  "3": "XXXXXXX ....XX. ...XX.. ..XXXX. .....XX XX...XX .XXXXX.",
  "4": "...XXX. ..XXXX. .XX.XX. XX..XX. XXXXXXX ....XX. ....XX.",
  "5": "XXXXXX. XX..... XXXXXX. .....XX .....XX XX...XX .XXXXX.",
  "6": "..XXXX. .XX.... XX..... XXXXXX. XX...XX XX...XX .XXXXX.",
  "7": "XXXXXXX XX...XX ....XX. ...XX.. ..XX... ..XX... ..XX...",
  "8": ".XXXXX. XX...XX XX...XX .XXXXX. XX...XX XX...XX .XXXXX.",
  "9": ".XXXXX. XX...XX XX...XX .XXXXXX .....XX ....XX. .XXXX..",
  "-": "....... ....... ....... XXXXXX. ....... ....... .......",
  ":": "....... ..XX... ..XX... ....... ..XX... ..XX... .......",
  ".": "....... ....... ....... ....... ....... ..XX... ..XX...",
  "!": "..XX... ..XX... ..XX... ..XX... ..XX... ....... ..XX...",
  "#": ".XX.XX. XXXXXXX .XX.XX. .XX.XX. .XX.XX. XXXXXXX .XX.XX.",
  "★": "...X... ..XXX.. XXXXXXX .XXXXX. ..XXX.. .XX.XX. XX...XX",
  "©": ".XXXXX. X.....X X.XXX.X X.X...X X.XXX.X X.....X .XXXXX.",
  "<": "...XX.. ..XXX.. .XXXX.. XXXXX.. .XXXX.. ..XXX.. ...XX..",
  ">": "..XX... ..XXX.. ..XXXX. ..XXXXX ..XXXX. ..XXX.. ..XX...",
};

const FONT = new Map<string, Uint8Array>();
for (const [ch, rows] of Object.entries(GLYPHS)) {
  const bits = new Uint8Array(49);
  rows.split(" ").forEach((row, y) => {
    for (let x = 0; x < 7; x++) bits[y * 7 + x] = row[x] === "X" ? 1 : 0;
  });
  FONT.set(ch, bits);
}

type Ink = number | readonly number[];

export function drawText(s: Surface, str: string, x: number, y: number, ink: Ink, scale = 1, track = 0): void {
  let cx = x;
  for (const ch of str) {
    const g = FONT.get(ch);
    if (g) {
      for (let gy = 0; gy < 7; gy++) {
        const c = typeof ink === "number" ? ink : ink[gy];
        for (let gx = 0; gx < 7; gx++) {
          if (g[gy * 7 + gx]) fillRect(s, cx + gx * scale, y + gy * scale, scale, scale, c);
        }
      }
    }
    cx += 8 * scale + track;
  }
}

export function textWidth(str: string, scale = 1, track = 0): number {
  const n = [...str].length;
  return n * 8 * scale + (n - 1) * track - scale;
}

export function centerX(s: Surface, str: string, scale = 1, track = 0): number {
  return Math.floor((s.w - textWidth(str, scale, track)) / 2);
}

function drawCentered(s: Surface, str: string, y: number, ink: Ink): void {
  drawText(s, str, centerX(s, str), y, ink);
}

const blinkOn = (f: number): boolean => ((f / BLINK_FRAMES) | 0) % 2 === 0;

export function drawTitle(s: Surface, str: string, y: number, ink: Ink, scale: number, track: number, shadow: number, outline: number | null): void {
  const x = centerX(s, str, scale, track);
  drawText(s, str, x + scale, y + scale, shadow, scale, track);
  if (outline !== null) {
    for (let oy = -1; oy <= 1; oy++) {
      for (let ox = -1; ox <= 1; ox++) if (ox || oy) drawText(s, str, x + ox, y + oy, outline, scale, track);
    }
  }
  drawText(s, str, x, y, ink, scale, track);
}

type Star = { x: number; y: number; layer: number; twinkle: number };

const STARS: Star[] = (() => {
  const rnd = mulberry32(0x68);
  const out: Star[] = [];
  for (let i = 0; i < 60; i++) {
    let layer = 2;
    if (i < 30) layer = 0;
    else if (i < 48) layer = 1;
    out.push({ x: rnd() * NES_W, y: 8 + Math.floor(rnd() * 224), layer, twinkle: Math.floor(rnd() * 64) });
  }
  return out;
})();
const STAR_SPEED = [1 / 16, 1 / 8, 1 / 4];
const STAR_INK = [0x03, 0x13, 0x23];

export function drawStars(s: Surface, f: number, maxLayer: number): void {
  for (const st of STARS) {
    if (st.layer > maxLayer) continue;
    const x = Math.floor(mod(st.x - f * STAR_SPEED[st.layer], NES_W));
    const lit = st.layer === 2 && mod(f + st.twinkle, 64) < 6;
    put(s, x, st.y, lit ? 0x33 : STAR_INK[st.layer]);
    if (lit) {
      put(s, x - 1, st.y, 0x23);
      put(s, x + 1, st.y, 0x23);
      put(s, x, st.y - 1, 0x23);
      put(s, x, st.y + 1, 0x23);
    }
  }
}

export const COVER_W = 72;
export const COVER_H = 96;

const WING_INNER = [
  "B".repeat(22),
  "B".repeat(22),
  "BBBBBBBBWWWBWWWBBBBBBB",
  "BBBBBBBBWBBBWBWBBBBBBB",
  "BBBBBBBBWWWBWWWBBBBBBB",
  "BBBBBBBBWBWBWBWBBBBBBB",
  "BBBBBBBBWWWBWWWBBBBBBB",
  "Y".repeat(22),
  "B".repeat(22),
];
const CAR_MID = [
  ".......BBBB.......",
  "......BBWWBB......",
  ".....BBBWWBBB.....",
  "....BBBBWWBBBB....",
  "BBBBBBBBWWBBBBBBBB",
  "BBYYBBBBWWBBBBYYBB",
  "BBYYBBBBWWBBBBYYBB",
  "BBBBBBBBWWBBBBBBBB",
  ".BBBBBBYWWYBBBBBB.",
  "..KKKKKKKKKKKKKK..",
  "...KKKKKKKKKKKK...",
];
const CAR = makeSprite(
  [
    ...WING_INNER.map((r) => `....W${r}W....`),
    `${".".repeat(15)}BB${".".repeat(15)}`,
    ...CAR_MID.map((m, i) => {
      const cap = i === 0 || i === CAR_MID.length - 1;
      return `${cap ? ".KKKKK." : "KGKKKKK"}${m}${cap ? ".KKKKK." : "KKKKKGK"}`;
    }),
    `.${"S".repeat(30)}.`,
  ],
  { B: 0x03, W: 0x30, Y: 0x28, K: 0x0f, G: 0x00, S: 0x00 },
);

const CLOUD = makeSprite(["...WWW....", ".WWWWWW.W.", "WWWWWWWWWW"], { W: 0x30 });

const LAP_CORNERS = [[46, 4], [67, 4], [46, 11], [67, 11]] as const;
const LAP_PATH: Array<[number, number]> = [];
for (let x = 47; x <= 66; x++) LAP_PATH.push([x, 4]);
for (let y = 5; y <= 10; y++) LAP_PATH.push([67, y]);
for (let x = 66; x >= 47; x--) LAP_PATH.push([x, 11]);
for (let y = 10; y >= 5; y--) LAP_PATH.push([46, y]);

export function drawRacingCover(s: Surface, f: number): void {
  fillRect(s, 0, 0, COVER_W, COVER_H, 0x0f);
  drawText(s, "GP68", 4, 5, 0x16);
  strokeRect(s, 46, 4, 22, 8, 0x30);
  for (const [cx, cy] of LAP_CORNERS) put(s, cx, cy, 0x0f);
  const [dx, dy] = LAP_PATH[Math.floor(f / 3) % LAP_PATH.length];
  put(s, dx, dy, 0x28);

  const horizon = 41;
  fillRect(s, 1, 16, 70, horizon - 15, 0x21);
  blit(s, CLOUD, Math.floor(mod(10 - f / 24, 90)) - 10, 20);
  blit(s, CLOUD, Math.floor(mod(52 - f / 24, 90)) - 10, 27);
  for (let x = 1; x <= 70; x++) {
    const h = Math.max(1, Math.round(3 + 2 * Math.sin(x * 0.21 + 0.6) + 1.3 * Math.sin(x * 0.53 + 2)));
    fillRect(s, x, horizon + 1 - h, 1, h, 0x1c);
  }

  const bend = 5 + 4 * Math.sin(f / 90);
  const roadCenter = (d: number) => 36 + bend * ((53 - d) / 53) ** 2;
  const scroll = f * 0.5;
  for (let y = horizon + 1; y <= 94; y++) {
    const d = y - horizon;
    const hw = d * 0.6;
    const cx = roadCenter(d);
    const edge = Math.max(1, hw * 0.12);
    const dash = (Math.floor(80 / d + scroll) & 1) === 0;
    const dashW = Math.max(0.6, hw * 0.045);
    for (let x = 1; x <= 70; x++) {
      const ad = Math.abs(x + 0.5 - cx);
      let c = 0x10;
      if (ad > hw) c = 0x2a;
      else if (ad > hw - edge) c = 0x02;
      else if (dash && ad < dashW) c = 0x30;
      put(s, x, y, c);
    }
  }

  for (let k = 0; k < 4; k++) {
    const zw = 2 + mod(k * 12 - scroll, 48);
    const d = 80 / zw;
    const y = Math.round(horizon + d);
    if (y > 94 || d < 3) continue;
    const hw = d * 0.6;
    const cx = roadCenter(d);
    const ph = Math.max(2, Math.round(d * 0.4));
    const pw = d > 30 ? 2 : 1;
    const band = d > 25 ? 1 : 0;
    for (const side of [-1, 1]) {
      const px = Math.round(cx + side * (hw + 2 + d * 0.15)) - (side < 0 ? pw - 1 : 0);
      for (let yy = y - ph + 1; yy <= y; yy++) {
        fillRect(s, px, yy, pw, 1, ((y - yy) >> band) & 1 ? 0x30 : 0x16);
      }
    }
  }

  blit(s, CAR, 20, 71 + (f > 0 && (f >> 2) & 1 ? 1 : 0));
  strokeRect(s, 0, 0, COVER_W, COVER_H, 0x28);
}

const UNIT_BASE = ["..KKKK..", ".KHHHHK.", "KHHHHHHK", "KHFFFFHK", "KFKFFKFK", ".KFFFFK.", ".KBBBBK.", "KBBLLBBK", ".KBBBBK.", ".KK..KK."];

function makeUnit(top: readonly [string, string], key: Readonly<Record<string, number>>): Surface {
  return makeSprite([...top, ...UNIT_BASE], { K: 0x0f, F: 0x36, ...key });
}

const UNIT_KNIGHT = makeUnit(["...RR...", "...RR..."], { H: 0x10, B: 0x00, L: 0x28, R: 0x16 });
const UNIT_MAGE = makeUnit(["....K...", "...KHK.."], { H: 0x13, B: 0x23, L: 0x28 });
const UNIT_RANGER = makeUnit(["......Y.", ".....Y.."], { H: 0x2a, B: 0x18, L: 0x27, Y: 0x28 });
const UNIT_BRUTE = makeUnit(["W......W", ".W....W."], { H: 0x04, B: 0x16, L: 0x28, W: 0x30 });

const UNITS: ReadonlyArray<readonly [Surface, number, number, boolean]> = [
  [UNIT_MAGE, 2, 0, false],
  [UNIT_BRUTE, 1, 2, false],
  [UNIT_KNIGHT, 3, 1, true],
  [UNIT_RANGER, 4, 2, false],
];

const COIN_KEY = { K: 0x0f, Y: 0x28, y: 0x38, o: 0x18 };
const COIN_FRAMES = [
  makeSprite(["..KKK..", ".KYYYK.", "KyYYYoK", "KYYoYoK", "KYYoYoK", ".KYYoK.", "..KKK.."], COIN_KEY),
  makeSprite(["..KKK..", "..KYK..", ".KyYoK.", ".KYoYK.", ".KYoYK.", "..KoK..", "..KKK.."], COIN_KEY),
  makeSprite(["...K...", "..KyK..", "..KYK..", "..KoK..", "..KYK..", "..KoK..", "...K..."], COIN_KEY),
];
const COIN_SPIN = [0, 1, 2, 1];

function drawShard(s: Surface, cx: number, baseY: number, h: number, halfW: number, fill: number, light: number, dark: number): void {
  const grow = Math.max(1, h * 0.4);
  for (let t = 0; t < h; t++) {
    const y = baseY - h + 1 + t;
    const hw = Math.min(halfW, Math.floor(((t + 1) / grow) * halfW));
    for (let x = cx - hw; x <= cx + hw; x++) {
      let c = fill;
      if (x === cx - hw && hw > 0) c = light;
      else if (x > cx) c = dark;
      put(s, x, y, c);
    }
  }
}

const HEX_S = 8;
const SQ3 = Math.sqrt(3);
const HEX_W = HEX_S * SQ3;
const BOARD_ROWS = 5;
const BOARD_COLS = 4;
const BOARD_OX = 36 - (HEX_W * (BOARD_COLS - 1) + HEX_W / 2) / 2;
const BOARD_OY = 54;

function hexCenter(row: number, col: number): [number, number] {
  return [BOARD_OX + HEX_W * (col + (row & 1) / 2), BOARD_OY + (1.5 * HEX_S * row) / 2];
}

const BOARD_MASK = new Uint8Array(COVER_W * COVER_H);

export function drawAutobattlerCover(s: Surface, f: number): void {
  fillRect(s, 0, 0, COVER_W, COVER_H, 0x0f);
  for (let i = 0; i < 12; i++) {
    const x = 2 + Math.floor(hash2(i, 7) * 68);
    const y = 1 + Math.floor(mod(hash2(i, 3) * 93 + f / 10, 93));
    put(s, x, y, i % 3 ? 0x13 : 0x23);
  }
  drawShard(s, 20, 50, 28, 4, 0x04, 0x23, 0x03);
  drawShard(s, 32, 49, 18, 3, 0x04, 0x23, 0x03);
  drawShard(s, 51, 50, 32, 5, 0x04, 0x23, 0x03);
  drawShard(s, 63, 49, 17, 3, 0x04, 0x23, 0x03);

  BOARD_MASK.fill(0);
  const glow = f > 0 && (f >> 3) & 1 ? 0x30 : 0x2c;
  for (let y = 1; y <= 94; y++) {
    for (let x = 1; x <= 70; x++) {
      const X = x + 0.5 - BOARD_OX;
      const Y = (y + 0.5 - BOARD_OY) * 2;
      const qf = ((SQ3 / 3) * X - Y / 3) / HEX_S;
      const rf = ((2 / 3) * Y) / HEX_S;
      const sf = -qf - rf;
      let q = Math.round(qf);
      let r = Math.round(rf);
      const sr = Math.round(sf);
      const dq = Math.abs(q - qf);
      const dr = Math.abs(r - rf);
      const ds = Math.abs(sr - sf);
      if (dq > dr && dq > ds) q = -r - sr;
      else if (dr > ds) r = -q - sr;
      const row = r;
      const col = q + (r - (r & 1)) / 2;
      if (row < 0 || row >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) continue;
      BOARD_MASK[y * COVER_W + x] = 1;
      const ddx = X - HEX_W * (q + r / 2);
      const ddy = Y - 1.5 * HEX_S * r;
      const d = Math.max(Math.abs(ddx), Math.abs(0.5 * ddx + 0.866 * ddy), Math.abs(0.5 * ddx - 0.866 * ddy)) / (0.866 * HEX_S);
      let c = 0x03;
      if (d > 0.84) c = 0x02;
      else if (row === 2 && col === 3 && d > 0.62) c = glow;
      else if (d > 0.6 && ddy < -1) c = 0x13;
      else if (row === 2 && col === 1 && d > 0.3 && d < 0.46) c = 0x13;
      else if (hash2(x, y) < 0.04) c = 0x13;
      put(s, x, y, c);
    }
  }
  for (let x = 1; x <= 70; x++) {
    for (let y = 2; y <= 94; y++) {
      if (BOARD_MASK[y * COVER_W + x]) continue;
      let k = 0;
      for (let j = 1; j <= 5; j++) {
        if (y - j >= 0 && BOARD_MASK[(y - j) * COVER_W + x]) {
          k = j;
          break;
        }
      }
      if (!k) continue;
      let c = 0x02;
      if (k === 1) c = 0x03;
      else if (k > 2 && x % 4 === 0) c = 0x0f;
      put(s, x, y, c);
    }
  }

  drawShard(s, 6, 60, 24, 3, 0x2c, 0x30, 0x1c);
  drawShard(s, 11, 62, 15, 2, 0x2c, 0x30, 0x1c);
  const coin = COIN_FRAMES[f > 0 ? COIN_SPIN[(f >> 3) & 3] : 0];
  blit(s, coin, 60 - (coin.w >> 1), 24 + (f > 0 && (f >> 4) & 1 ? 1 : 0));

  UNITS.forEach(([sprite, row, col, starred], i) => {
    const [cx, cy] = hexCenter(row, col);
    const bob = f > 0 && ((f >> 4) + i) & 1 ? 1 : 0;
    const x = Math.round(cx) - 4;
    const top = Math.round(cy) + 2 - sprite.h - bob;
    blit(s, sprite, x, top);
    fillRect(s, x, top - 4, 8, 2, 0x0f);
    fillRect(s, x, top - 4, 6, 1, 0x2a);
    fillRect(s, x, top - 3, 4, 1, 0x12);
    if (starred) {
      for (let p = 0; p < 3; p++) {
        const sx = x - 2 + p * 4;
        put(s, sx + 1, top - 9, 0x28);
        fillRect(s, sx, top - 8, 3, 1, 0x28);
        put(s, sx + 1, top - 7, 0x28);
      }
    }
  });

  strokeRect(s, 0, 0, COVER_W, COVER_H, 0x23);
}

const KING_PROFILE = [
  ...[3, 5, 6, 7, 7, 7, 6, 5, 4],
  ...[8, 8, 6],
  ...[4, 4, 4],
  ...[4, 5, 5, 5, 6, 6, 7, 8, 9, 10],
  ...[12, 12, 10],
  ...[13, 13, 13, 12],
];

const KING = (() => {
  const crossRows = 8;
  const pad = 2;
  const w = 13 * 2 + 1 + pad * 2;
  const h = crossRows + KING_PROFILE.length + pad * 2;
  const cx = w >> 1;
  const mask = new Uint8Array(w * h);
  const half = (row: number) => {
    if (row < crossRows) return row >= 2 && row <= 3 ? 4 : 1;
    return KING_PROFILE[row - crossRows];
  };
  for (let row = 0; row < crossRows + KING_PROFILE.length; row++) {
    const hw = half(row);
    for (let x = cx - hw; x <= cx + hw; x++) mask[(row + pad) * w + x] = 1;
  }
  const s = makeSurface(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x]) {
        const row = y - pad;
        const hw = half(row);
        const groove = row === crossRows + 8 || row === crossRows + 11 || row === crossRows + 25;
        let c = x - cx > hw * 0.3 ? 0x10 : 0x30;
        if (x - cx < -hw + 1 && hw > 2) c = 0x30;
        if (groove && hw > 2) c = 0x0f;
        if (row >= crossRows + 9 && row <= crossRows + 10 && hw > 6) c = (x + row) & 1 ? 0x23 : 0x13;
        s.px[y * w + x] = c;
        continue;
      }
      let near = false;
      for (let oy = -2; oy <= 2 && !near; oy++) {
        for (let ox = -2; ox <= 2; ox++) {
          if (Math.abs(ox) + Math.abs(oy) > 3) continue;
          const xx = x + ox;
          const yy = y + oy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h && mask[yy * w + xx]) {
            near = true;
            break;
          }
        }
      }
      if (near) s.px[y * w + x] = 0x0f;
    }
  }
  return s;
})();

const BADGE = makeSprite(["..GGG..", ".GGWGG.", "GWWWWWG", "GGWWWGG", "GGWGWGG", ".GGGGG.", "..GGG.."], { G: 0x2a, W: 0x30 });

const PAWN = makeSprite(["..R..", ".RKK.", ".RKK.", "..R..", ".RKK.", "RKKKK", "RKKKK"], { K: 0x0f, R: 0x13 });

const CHESS_HORIZON = 40;
const CHESS_F = 72;
const CHESS_H = 324;
const CHESS_ZB = CHESS_H / 54;
const BAYER_4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const CHESS_SKY = [0x0f, 0x02, 0x03];

export function drawChessCover(s: Surface, f: number): void {
  fillRect(s, 0, 0, COVER_W, COVER_H, 0x0f);
  for (let y = 1; y <= 94; y++) {
    const v = Math.min(1.999, Math.max(0, (y - 6) / 26));
    const base = Math.floor(v);
    for (let x = 1; x <= 70; x++) {
      const up = (v - base) * 16 > BAYER_4[(y & 3) * 4 + (x & 3)] ? 1 : 0;
      put(s, x, y, CHESS_SKY[base + up]);
    }
  }
  for (let i = 0; i < 7; i++) {
    const x = 3 + Math.floor(hash2(i, 11) * 66);
    const y = 3 + Math.floor(hash2(i, 5) * 22);
    put(s, x, y, f > 0 && ((f >> 3) + i) % 5 === 0 ? 0x30 : 0x23);
  }
  for (let y = CHESS_HORIZON + 1; y <= 94; y++) {
    const dy = y - CHESS_HORIZON;
    const Z = CHESS_H / dy;
    const zz = Z - CHESS_ZB;
    if (zz < 0) continue;
    const rank = Math.floor(zz);
    if (rank > 7) continue;
    let fog = 0;
    if (rank >= 7) fog = 2;
    else if (rank >= 6) fog = 1;
    for (let x = 1; x <= 70; x++) {
      const X = ((x + 0.5 - 36) * Z) / CHESS_F;
      const file = Math.floor(X + 4);
      if (file < 0 || file > 7) continue;
      if (fog === 2 && (x + y) & 1) continue;
      if (fog === 1 && (x & 1) === 0 && (y & 1) === 0) continue;
      const light = ((file + rank) & 1) === 1;
      let c = light ? 0x10 : 0x23;
      if (dy > 26 && hash2(x, y) < (light ? 0.05 : 0.07)) c = light ? 0x00 : 0x13;
      const ax = Math.abs(X + 2.5);
      if ((zz >= 1.3 && zz <= 3.6 && ax < 0.16) || (zz > 3.6 && zz <= 4.7 && ax < (0.42 * (4.7 - zz)) / 1.1)) c = 0x27;
      put(s, x, y, c);
    }
  }
  const pawnZ = CHESS_ZB + 6.4;
  for (let file = 0; file < 8; file++) {
    const x = Math.round(36 + ((file - 3.5) * CHESS_F) / pawnZ);
    blit(s, PAWN, x - 2, Math.round(CHESS_HORIZON + CHESS_H / pawnZ) - PAWN.h + 1);
  }
  if (f === 0 || (f >> 5) % 4 !== 3) blit(s, BADGE, 20, 66);
  blit(s, KING, 37 - (KING.w >> 1), 92 - KING.h);
  strokeRect(s, 0, 0, COVER_W, COVER_H, 0x10);
}

const COVER_DRAW: Record<GameId, (s: Surface, f: number) => void> = {
  racing: drawRacingCover,
  autobattler: drawTftCover,
  chess: drawChessCover,
};

export const GAME_TITLE: Record<GameId, string> = {
  racing: "GRAND PRIX 68",
  autobattler: "FULL STACK TACTICS",
  chess: "CHECKMATE",
};

export const COVER_X = [8, 92, 176];
export const COVER_Y = 50;
const RESUME_BOX = [178, 202, 68, 18] as const;
const ERROR_BOX = [36, 72, 184, 96] as const;
const TEAR_INK = [0x15, 0x28, 0x2c, 0x30];
const CURVATURE = 0.15;
const LOGO_INK = [0x38, 0x28, 0x28, 0x27, 0x27, 0x16, 0x16];
const ARCADE_INK = [0x33, 0x33, 0x23, 0x23, 0x23, 0x13, 0x13];
export const HEADER_INK = [0x30, 0x30, 0x33, 0x33, 0x23, 0x23, 0x13];

const VERTEX_SHADER = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform vec2 uSrcSize;
uniform float uTime;
uniform float uPower;
uniform float uEmissive;
uniform float uCurvature;
uniform float uScanline;
uniform float uMask;
uniform float uVignette;
uniform float uRgbShift;
uniform float uFlicker;
uniform float uBrightness;
uniform float uContrast;
uniform float uSaturation;
varying vec2 vUv;

vec3 toSRGB(vec3 c) {
  c = max(c, 0.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 toLinear(vec3 c) {
  c = max(c, 0.0);
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

void main() {
  vec2 c = vUv * 2.0 - 1.0;
  c *= 1.0 + uCurvature * dot(c, c) * 0.5;
  vec2 edge = 1.0 - abs(c);
  float bezel = smoothstep(0.0, 0.025, edge.x) * smoothstep(0.0, 0.025, edge.y);

  float p = clamp(uPower, 0.0, 1.0);
  float hx = smoothstep(0.02, 0.22, p);
  float vy = mix(0.006, 1.0, smoothstep(0.25, 0.7, p));
  float winX = clamp((hx - abs(c.x)) / max(hx * 0.06, 0.002), 0.0, 1.0);
  float winY = clamp((vy - abs(c.y)) / max(vy * 0.08, 0.004), 0.0, 1.0);
  float whiteMix = 1.0 - smoothstep(0.3, 0.8, p);
  float boost = 1.0 + 3.0 * (1.0 - smoothstep(0.2, 0.9, p));

  vec2 suv = vec2(c.x, c.y / vy) * 0.5 + 0.5;
  vec3 col;
  col.r = texture2D(uMap, suv + vec2(uRgbShift, 0.0)).r;
  col.g = texture2D(uMap, suv).g;
  col.b = texture2D(uMap, suv - vec2(uRgbShift, 0.0)).b;

  col = toSRGB(col);
  col = (col - 0.5) * uContrast + 0.5;
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(luma), col, uSaturation) * uBrightness;
  col = toLinear(col);

  float line = suv.y * uSrcSize.y;
  float scanAA = 1.0 - smoothstep(0.3, 0.7, fwidth(line));
  float scanW = 0.5 - 0.5 * cos(6.28318530718 * fract(line));
  col *= 1.0 - uScanline * (1.0 - scanW) * scanAA;

  float triad = (c.x * 0.5 + 0.5) * uSrcSize.x * 3.0;
  float maskAA = 1.0 - smoothstep(0.25, 0.6, fwidth(triad));
  vec3 phase = vec3(0.0, 1.0 / 3.0, 2.0 / 3.0);
  vec3 m = 0.5 + 0.5 * cos(6.28318530718 * (fract(triad / 3.0) - phase));
  vec3 mask = (1.0 - uMask * (1.0 - m)) / (1.0 - uMask * 0.5);
  col *= mix(vec3(1.0), mask, maskAA);

  vec2 vuv = c * 0.5 + 0.5;
  float vig = clamp(pow(16.0 * vuv.x * vuv.y * (1.0 - vuv.x) * (1.0 - vuv.y), uVignette), 0.0, 1.0);
  col *= vig * bezel;
  col *= 1.0 - uFlicker * (0.5 + 0.5 * sin(uTime * 377.0));

  col = mix(col, vec3(1.0), whiteMix);
  col *= boost * winX * winY * step(0.0005, p) * uEmissive;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createScreenSystem(): ScreenSystem {
  const canvas = document.createElement("canvas");
  canvas.width = NES_W;
  canvas.height = NES_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("screen: 2d context unavailable");
  ctx.imageSmoothingEnabled = false;
  const image = ctx.createImageData(NES_W, NES_H);
  const out = new Uint32Array(image.data.buffer);

  const fb = makeSurface(NES_W, NES_H, 0x0f);
  const covers = GAMES.map(() => makeSurface(COVER_W, COVER_H));

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uSrcSize: { value: new THREE.Vector2(NES_W, NES_H) },
      uTime: { value: 0 },
      uPower: { value: 0 },
      uEmissive: { value: 2.2 },
      uCurvature: { value: CURVATURE },
      uScanline: { value: 0.15 },
      uMask: { value: 0.12 },
      uVignette: { value: 0.3 },
      uRgbShift: { value: 0.002 },
      uFlicker: { value: 0.01 },
      uBrightness: { value: 1.1 },
      uContrast: { value: 1.05 },
      uSaturation: { value: 1.1 },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    toneMapped: false,
  });

  let state: ScreenState = "off";
  let selected = 0;
  let resumeFocus = false;
  let stateFrame = 0;
  let acc = 0;
  let time = 0;
  let power = 0;
  let errorFrame = -1;
  const avg = new THREE.Color(0, 0, 0);

  const renderCover = (i: number, f: number) => {
    const s = covers[i];
    COVER_DRAW[GAMES[i]](s, f);
    return s;
  };

  const drawAttract = (f: number): Uint8Array => {
    fb.px.fill(0x0f);
    drawStars(fb, f, 2);
    drawTitle(fb, "RANDLE", 60, LOGO_INK, 3, 0, 0x03, 0x0f);
    drawTitle(fb, "ARCADE", 92, ARCADE_INK, 2, 4, 0x03, null);
    fillRect(fb, 64, 114, 52, 1, 0x13);
    fillRect(fb, 140, 114, 52, 1, 0x13);
    drawText(fb, "★", 124, 111, 0x28);
    if (blinkOn(f)) drawCentered(fb, "INSERT COIN", 150, 0x30);
    drawCentered(fb, "© 2026 RANDLE", 206, 0x10);
    return f < 12 ? DARK[3 - (f >> 2)] : IDENTITY;
  };

  const drawSelectFrame = (f: number, frameInk: number) => {
    fb.px.fill(0x0f);
    drawStars(fb, f, 1);
    drawTitle(fb, "SELECT GAME", 16, HEADER_INK, 2, 0, 0x03, null);
    covers.forEach((_, i) => blit(fb, renderCover(i, i === selected ? f : 0), COVER_X[i], COVER_Y));
    strokeRect(fb, COVER_X[selected] - 3, COVER_Y - 3, COVER_W + 6, COVER_H + 6, frameInk, 2);
    const title = GAME_TITLE[GAMES[selected]];
    const tx = centerX(fb, title);
    drawText(fb, title, tx, 158, 0x28);
    drawText(fb, "<", tx - 16, 158, 0x23);
    drawText(fb, ">", tx + textWidth(title) + 9, 158, 0x23);
  };

  const drawResume = (f: number) => {
    const [x, y, w, h] = RESUME_BOX;
    const lit = resumeFocus && blinkOn(f * 2);
    fillRect(fb, x, y, w, h, lit ? 0x28 : 0x0f);
    strokeRect(fb, x, y, w, h, resumeFocus ? 0x28 : 0x13);
    drawText(fb, "RESUME", x + 6, y + 5, lit ? 0x0f : 0x30);
    drawText(fb, ">", x + w - 13, y + 5, lit ? 0x0f : 0x28);
  };

  const drawSelect = (f: number): Uint8Array => {
    drawSelectFrame(f, resumeFocus ? 0x00 : (f >> 3) & 1 ? 0x30 : 0x28);
    if (!resumeFocus && blinkOn(f)) drawCentered(fb, "PUSH START", 182, 0x30);
    drawText(fb, "© 2026 RANDLE", 10, 210, 0x00);
    drawResume(f);
    return IDENTITY;
  };

  const drawLaunch = (f: number): Uint8Array => {
    if (f < 6) {
      drawSelectFrame(f, 0x30);
      drawCentered(fb, "PUSH START", 182, 0x30);
    } else {
      fb.px.fill(0x0f);
      const scale = f < 15 ? 2 : 3;
      const cover = renderCover(selected, f);
      blit(fb, cover, (NES_W - COVER_W * scale) >> 1, (NES_H - COVER_H * scale) >> 1, scale);
    }
    if (f < 2) return BRIGHT[2];
    if (f < 18) return IDENTITY;
    if (f >= LAUNCH_FRAMES) return BRIGHT[4];
    return BRIGHT[1 + Math.floor((f - 18) / 6)];
  };

  const drawError = (f: number) => {
    if (f < 30) {
      for (let y = 0; y < NES_H; y += 2) {
        const r = hash2(y, f);
        if (r < 0.35) fillRect(fb, Math.floor(hash2(f, y) * NES_W) - 64, y, 64 + Math.floor(r * 200), 2, TEAR_INK[(r * 40) & 3]);
      }
    }
    if (f < 10 && f % 4 < 2) return;
    const [x, y, w, h] = ERROR_BOX;
    fillRect(fb, x + 4, y + 4, w, h, 0x0f);
    fillRect(fb, x, y, w, h, 0x10);
    strokeRect(fb, x, y, w, h, 0x30);
    fillRect(fb, x + 2, y + 2, w - 4, 12, 0x02);
    drawText(fb, "ERROR", x + 5, y + 4, 0x30);
    fillRect(fb, x + w - 14, y + 3, 10, 10, 0x10);
    drawText(fb, "X", x + w - 13, y + 4, 0x0f);
    fillRect(fb, x + 10, y + 24, 16, 16, 0x16);
    drawText(fb, "!", x + 14, y + 29, 0x30);
    drawText(fb, "INPUT OVERFLOW", x + 34, y + 24, 0x0f);
    drawText(fb, "HOPPER JAMMED", x + 34, y + 36, 0x0f);
    if (blinkOn(f * 2)) drawText(fb, "PAYING OUT...", x + 34, y + 52, 0x05);
    const bx = x + (w - 40) / 2;
    fillRect(fb, bx, y + h - 22, 40, 14, 0x20);
    strokeRect(fb, bx, y + h - 22, 40, 14, 0x0f);
    drawText(fb, "OK", bx + 12, y + h - 19, 0x0f);
  };

  const present = () => {
    let lut = IDENTITY;
    if (state === "off") fb.px.fill(0x0f);
    else if (state === "attract") lut = drawAttract(stateFrame);
    else if (state === "select") lut = drawSelect(stateFrame);
    else lut = drawLaunch(stateFrame);
    if (errorFrame >= 0) drawError(errorFrame);

    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    const px = fb.px;
    for (let i = 0; i < px.length; i++) {
      const idx = lut[px[i]];
      out[i] = PACKED[idx];
      if ((i & 3) === 0 && ((i >> 8) & 3) === 0) {
        r += LINEAR[idx * 3];
        g += LINEAR[idx * 3 + 1];
        b += LINEAR[idx * 3 + 2];
        n++;
      }
    }
    avg.setRGB(r / n, g / n, b / n);
    ctx.putImageData(image, 0, 0);
    texture.needsUpdate = true;
  };

  const system: ScreenSystem = {
    canvas,
    texture,
    material,
    state,
    setState(next) {
      if (next === state) return;
      state = next;
      system.state = next;
      stateFrame = 0;
      present();
    },
    moveSelection(dir) {
      if (state === "launch") return;
      selected = mod(selected + dir, GAMES.length);
      resumeFocus = false;
      if (state === "select") {
        stateFrame = 0;
        present();
      }
    },
    getSelected() {
      return GAMES[selected];
    },
    select(index) {
      if (state === "launch") return;
      selected = mod(index, GAMES.length);
      resumeFocus = false;
      stateFrame = 0;
      present();
    },
    setResumeFocus(on) {
      if (state !== "select" || on === resumeFocus) return;
      resumeFocus = on;
      stateFrame = 0;
      present();
    },
    isResumeFocused() {
      return resumeFocus;
    },
    pick(uv) {
      const cx = uv.x * 2 - 1;
      const cy = uv.y * 2 - 1;
      const k = 1 + CURVATURE * (cx * cx + cy * cy) * 0.5;
      const x = (cx * k * 0.5 + 0.5) * NES_W;
      const y = (0.5 - cy * k * 0.5) * NES_H;
      const inside = (bx: number, by: number, bw: number, bh: number) => x >= bx && x < bx + bw && y >= by && y < by + bh;
      if (errorFrame >= 0) {
        const [ex, ey, ew, eh] = ERROR_BOX;
        return inside(ex + (ew - 40) / 2, ey + eh - 22, 40, 14) ? "ok" : null;
      }
      if (inside(...RESUME_BOX)) return "resume";
      const i = COVER_X.findIndex((cx0) => inside(cx0 - 3, COVER_Y - 3, COVER_W + 6, COVER_H + 6));
      return i >= 0 ? i : null;
    },
    setError(on) {
      errorFrame = on ? 0 : -1;
      present();
    },
    setGlitch(level) {
      const k = THREE.MathUtils.clamp(level, 0, 1);
      material.uniforms.uRgbShift.value = 0.002 + k * 0.012;
      material.uniforms.uFlicker.value = 0.01 + k * 0.12;
    },
    setPower(p) {
      power = THREE.MathUtils.clamp(p, 0, 1);
      material.uniforms.uPower.value = power;
    },
    update(dt) {
      time += dt;
      material.uniforms.uTime.value = time;
      acc = Math.min(acc + Math.max(dt, 0), STEP * 6);
      let stepped = false;
      while (acc >= STEP) {
        acc -= STEP;
        stateFrame++;
        if (errorFrame >= 0) errorFrame++;
        stepped = true;
      }
      if (stepped) present();
    },
    averageColor(target) {
      return target.copy(avg).multiplyScalar(power);
    },
  };

  present();
  return system;
}
