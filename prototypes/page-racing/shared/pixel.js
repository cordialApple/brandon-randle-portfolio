const MEASURED = {
  sky: 0x58a8f8, grass: 0x68d838, road: 0xa89898, edge: 0x2818c8, teal: 0x3888a8, orange: 0xf85808,
};
const NES_SNAP = {
  sky: 0x3cbcfc, grass: 0x58d854, road: 0xbcbcbc, edge: 0x0000bc, teal: 0x008888, orange: 0xf83800,
};
const SHARED = {
  black: 0x080808, white: 0xfcfcfc, blue68: 0x4428bc, gold: 0xf8b800, gray: 0x7c7c7c,
  grassDark: 0x00a800, red: 0xf83800, ridgeDark: 0x006868,
};

export const nesSnap = new URLSearchParams(location.search).has("nes");
export const HEX = { ...SHARED, ...(nesSnap ? NES_SNAP : MEASURED) };
export const CSS = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, `#${v.toString(16).padStart(6, "0")}`]));

const toU32 = (hex) => (0xff000000 | ((hex & 0xff) << 16) | (hex & 0xff00) | ((hex >> 16) & 0xff)) >>> 0;
export const C = Object.fromEntries(Object.entries(HEX).map(([k, v]) => [k, toU32(v)]));

const forceStill = new URLSearchParams(location.search).has("still");
if (forceStill) document.documentElement.classList.add("still");
export const reducedMotion = forceStill ? { matches: true, addEventListener() {} } : matchMedia("(prefers-reduced-motion: reduce)");

export function surface(canvas, w, h) {
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  const img = ctx.createImageData(w, h);
  return { w, h, ctx, img, buf: new Uint32Array(img.data.buffer) };
}

export function flush(s) {
  s.ctx.putImageData(s.img, 0, 0);
}

export function put(s, x, y, c) {
  x |= 0;
  y |= 0;
  if (x >= 0 && y >= 0 && x < s.w && y < s.h) s.buf[y * s.w + x] = c;
}

export function rect(s, x, y, w, h, c) {
  const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(s.w, Math.round(x + w)), y1 = Math.min(s.h, Math.round(y + h));
  for (let yy = y0; yy < y1; yy++) s.buf.fill(c, yy * s.w + x0, yy * s.w + x1);
}

export function sprite(rows, key) {
  const h = rows.length, w = rows[0].length;
  const px = new Array(w * h).fill(null);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch in key) px[y * w + x] = key[ch]; }));
  return { w, h, px };
}

export function blit(s, spr, x, y) {
  x = Math.round(x);
  y = Math.round(y);
  for (let j = 0; j < spr.h; j++)
    for (let i = 0; i < spr.w; i++) {
      const c = spr.px[j * spr.w + i];
      if (c !== null) put(s, x + i, y + j, c);
    }
}

const WING_INNER = [
  "B".repeat(22), "B".repeat(22),
  "BBBBBBBBWWWBWWWBBBBBBB", "BBBBBBBBWBBBWBWBBBBBBB", "BBBBBBBBWWWBWWWBBBBBBB",
  "BBBBBBBBWBWBWBWBBBBBBB", "BBBBBBBBWWWBWWWBBBBBBB",
  "Y".repeat(22), "B".repeat(22),
];
const CAR_MID = [
  ".......BBBB.......", "......BBWWBB......", ".....BBBWWBBB.....", "....BBBBWWBBBB....",
  "BBBBBBBBWWBBBBBBBB", "BBYYBBBBWWBBBBYYBB", "BBYYBBBBWWBBBBYYBB", "BBBBBBBBWWBBBBBBBB",
  ".BBBBBBYWWYBBBBBB.", "..KKKKKKKKKKKKKK..", "...KKKKKKKKKKKK...",
];
const LIVERY = { B: C.blue68, W: C.white, Y: C.gold, K: C.black, G: C.gray, S: C.gray };

export const CAR = sprite(
  [
    ...WING_INNER.map((r) => `....W${r}W....`),
    `${".".repeat(15)}BB${".".repeat(15)}`,
    ...CAR_MID.map((m, i) => {
      const cap = i === 0 || i === CAR_MID.length - 1;
      return `${cap ? ".KKKKK." : "KGKKKKK"}${m}${cap ? ".KKKKK." : "KKKKKGK"}`;
    }),
    `.${"S".repeat(30)}.`,
  ],
  LIVERY,
);

export const CAR_TOP = sprite(
  [".WWWWW.", "...B...", "KK.B.KK", "KKBBBKK", "..BWB..", "..BYB..", "..BWB..", "..BBB..", "KKBBBKK", "KK.B.KK", ".WWWWW."],
  LIVERY,
);

export const CLOUD = sprite(["...WWW....", ".WWWWWW.W.", "WWWWWWWWWW"], { W: C.white });

const mod = (a, n) => ((a % n) + n) % n;

export function trackBend(pos) {
  return Math.sin(pos / 140) * 0.9 + Math.sin(pos / 57 + 1.3) * 0.35;
}

export function drawScene(s, o) {
  const { pos = 0, bend = 0, skyShift = 0, gates = [], carBob = 0, carDx = 0 } = o;
  const W = s.w, H = s.h;
  const horizon = Math.round(H * 0.43);
  const D = H - horizon;
  const K = 80 * (D / 53);
  const k = (W * 0.42) / D;
  const bendPx = bend * W * 0.14;
  const roadCenter = (d) => W / 2 + bendPx * ((D - d) / D) ** 2;

  rect(s, 0, 0, W, horizon + 1, C.sky);
  for (let i = 0; i < Math.ceil(W / 46) + 1; i++) {
    blit(s, CLOUD, mod(i * 46 + 13 - skyShift * 0.5, W + 20) - 10, 6 + ((i * 37) % Math.max(4, horizon - 22)));
  }
  for (let x = 0; x < W; x++) {
    const u = x + skyShift;
    const hh = Math.max(1, Math.round(4 + 3 * Math.sin(u * 0.05 + 0.6) + 2 * Math.sin(u * 0.13 + 2) + 1.5 * Math.sin(u * 0.31)));
    rect(s, x, horizon + 1 - hh, 1, hh, C.teal);
  }

  for (let y = horizon + 1; y < H; y++) {
    const d = y - horizon;
    const hw = d * k;
    const cx = roadCenter(d);
    const edge = Math.max(1, hw * 0.1);
    const stripe = Math.floor(K / d + pos) & 1;
    const dashW = Math.max(0.6, hw * 0.035);
    const row = y * W;
    for (let x = 0; x < W; x++) {
      const ad = Math.abs(x + 0.5 - cx);
      let c = C.road;
      if (ad > hw) c = C.grass;
      else if (ad > hw - edge) c = C.edge;
      else if (stripe && ad < dashW) c = C.white;
      s.buf[row + x] = c;
    }
  }

  const props = [];
  for (let n = Math.floor(pos / 12) - 1; n < pos / 12 + 50; n++) props.push({ z: n * 12, kind: "pole" });
  for (const g of gates) props.push({ z: g.z, kind: g.kind });
  props
    .map((p) => ({ ...p, r: p.z - pos }))
    .filter((p) => p.r > 1.4 && K / p.r >= 2)
    .sort((a, b) => b.r - a.r)
    .forEach((p) => {
      const d = K / p.r;
      const y = Math.round(horizon + d);
      if (y > H + d) return;
      const hw = d * k;
      const cx = roadCenter(Math.min(d, D));
      if (p.kind === "pole") {
        const ph = Math.max(2, Math.round(d * 0.4));
        const pw = Math.max(1, Math.round(d * 0.05));
        const band = Math.max(1, Math.round(ph / 6));
        for (const side of [-1, 1]) {
          const px = Math.round(cx + side * (hw + 2 + d * 0.15)) - (side < 0 ? pw - 1 : 0);
          for (let yy = y - ph + 1; yy <= y; yy++) rect(s, px, yy, pw, 1, Math.floor((y - yy) / band) & 1 ? C.white : C.red);
        }
      } else {
        const postW = Math.max(1, Math.round(d * 0.06));
        const top = Math.round(y - d * 1.1);
        const bh = Math.max(2, Math.round(d * 0.22));
        const left = Math.round(cx - hw - postW - 1), right = Math.round(cx + hw + 1);
        rect(s, left, top, postW, y - top, C.gray);
        rect(s, right, top, postW, y - top, C.gray);
        const tile = Math.max(1, Math.round(bh / 2));
        for (let yy = 0; yy < bh; yy++)
          for (let xx = left; xx < right + postW; xx++) {
            const checker = (Math.floor((xx - left) / tile) + Math.floor(yy / tile)) & 1;
            const c = p.kind === "finish" ? (checker ? C.black : C.white) : yy === 0 || yy === bh - 1 ? C.black : checker ? C.orange : C.gold;
            put(s, xx, top + yy, c);
          }
      }
    });

  blit(s, CAR, Math.round(W / 2 - CAR.w / 2 + carDx), H - CAR.h - Math.max(2, Math.round(H * 0.04)) + carBob);
}

export function fitPixelCanvas(canvas, box, { targetH = 180, minScale = 2 } = {}) {
  const r = box.getBoundingClientRect();
  const scale = Math.max(minScale, Math.round(r.height / targetH));
  const w = Math.ceil(r.width / scale), h = Math.ceil(r.height / scale);
  canvas.style.width = `${w * scale}px`;
  canvas.style.height = `${h * scale}px`;
  return { w, h, scale };
}
