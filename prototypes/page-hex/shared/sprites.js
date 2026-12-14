import { DISCIPLINES } from "./data.js";

const N = 32;
const COST = { 1: "#9AA7B4", 2: "#4FD16A", 3: "#4F8FE8", 4: "#C054EC", 5: "#F2B33D" };
const INK = "#15162A";

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, "0")).join("");
const ramp = c => [mix(c, "#FFFFFF", 0.38), c, mix(c, INK, 0.42)];

const FIXED = {
  metal: ["#E6E8F5", "#AEB2CC", "#6C7096"],
  dmetal: ["#7A7FA6", "#4C5078", "#2E3154"],
  skin: ["#FFD9B8", "#F2B98E", "#C98A62"],
  navy: ["#4A4F86", "#2E3263", "#1D1F42"],
  wood: ["#C08A5E", "#8E5F3A", "#5E3B22"],
  blade: ["#FFFFFF", "#D8E6F5", "#8FA3C0"],
  gold: ["#FFE7A0", "#F2CF62", "#B8902E"],
  leather: ["#8E5F3A", "#6A4428", "#432A18"],
  shirt: ["#FFFFFF", "#D9DBF2", "#9C9FD0"],
  shadow: "#0E0F20", e: "#12D3F4", lens: "#7FE9FF", w: "#F0F0FF", k: INK, o: INK, glow: "#FFE66B", mouth: "#9A5B3E",
};

function canvasGrid() {
  const g = Array.from({ length: N }, () => Array(N).fill(0));
  const put = (x, y, k) => { if (x >= 0 && y >= 0 && x < N && y < N) g[y][x] = k; };
  return {
    g,
    px: put,
    rect(x, y, w, h, k) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, k); },
    ell(cx, cy, rx, ry, k, keep = () => true) {
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && keep(x, y)) put(x, y, k);
      }
    },
    emblem(rows, x0, y0) { rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === "1") put(x0 + x, y0 + y, "e"); })); },
  };
}

const legs = (d, pants, boots) => { d.rect(12, 25, 3, 3, pants); d.rect(17, 25, 3, 3, pants); d.rect(11, 28, 4, 2, boots); d.rect(17, 28, 4, 2, boots); };
const panel = (d, u) => { d.rect(13, 19, 7, 7, "panel"); d.emblem(u.emblem, 14, 20); };

const CLASSES = {
  knight(d, u) {
    legs(d, "dmetal", "metal");
    d.ell(16, 22, 6.5, 5, "cloth");
    d.ell(23, 22, 2, 3.5, "metal");
    d.ell(16, 11, 8, 7.5, "metal");
    d.rect(10, 10, 12, 3, "shadow");
    d.px(13, 11, "e"); d.px(19, 11, "e");
    d.rect(15, 1, 2, 4, "acc"); d.ell(17, 2.5, 3, 2, "acc");
    d.rect(25, 5, 2, 16, "blade"); d.rect(23, 20, 6, 2, "gold"); d.rect(25, 22, 2, 3, "leather"); d.rect(25, 25, 2, 1, "gold");
    d.rect(2, 16, 9, 10, "metal"); d.ell(6.5, 25.5, 4.5, 3.5, "metal");
    d.rect(3, 17, 7, 8, "cloth"); d.ell(6.5, 25, 3.5, 2.5, "cloth");
    d.emblem(u.emblem, 4, 19);
  },
  engineer(d, u) {
    legs(d, "cloth", "leather");
    d.ell(16, 22, 6.5, 5, "cloth");
    panel(d, u);
    d.ell(9, 22, 2, 3.5, "shirt"); d.ell(23, 22, 2, 3.5, "shirt");
    d.ell(9, 25.5, 1.6, 1.5, "leather"); d.ell(23, 25.5, 1.6, 1.5, "leather");
    d.ell(16, 12, 7.5, 7, "skin");
    if (u.look === "headphones") {
      d.ell(16, 8, 7.5, 5, "cloth", (x, y) => y <= 7);
      d.ell(16, 7, 9, 6, "dmetal", (x, y) => y <= 4 && (x <= 9 || x >= 22 || y <= 2));
      d.rect(6, 9, 3, 6, "acc"); d.rect(23, 9, 3, 6, "acc");
      d.rect(12, 11, 2, 2, "k"); d.rect(19, 11, 2, 2, "k");
    } else {
      d.ell(16, 8, 8, 5.5, "acc", (x, y) => y <= 8); d.rect(7, 8, 18, 2, "acc");
      d.rect(8, 11, 16, 2, "dmetal"); d.ell(12.5, 12, 2.3, 2, "lens"); d.ell(19.5, 12, 2.3, 2, "lens");
    }
    d.rect(15, 16, 3, 1, "mouth");
    d.rect(25, 13, 2, 12, "metal"); d.ell(26, 12, 3, 2.5, "metal"); d.px(26, 10, 0); d.px(26, 11, 0);
  },
  mage(d, u) {
    for (let y = 17; y < 30; y++) { const hw = Math.round(5 + (y - 17) * 0.45); d.rect(16 - hw, y, hw * 2, 1, "cloth"); }
    d.rect(11, 29, 4, 1, "leather"); d.rect(17, 29, 4, 1, "leather");
    panel(d, u);
    d.ell(9.5, 21, 2.2, 3.5, "cloth"); d.ell(22.5, 21, 2.2, 3.5, "cloth");
    d.ell(23, 24.5, 1.5, 1.5, "skin");
    d.ell(16, 12.5, 6.5, 6, "shadow");
    d.px(13, 13, "glow"); d.px(14, 13, "glow"); d.px(18, 13, "glow"); d.px(19, 13, "glow");
    for (let y = 0; y <= 8; y++) { const hw = Math.round(1 + y * 0.85); d.rect(16 - hw + (y < 3 ? 2 - y : 0), y, hw * 2, 1, "cloth"); }
    d.rect(9, 7, 14, 1, "acc");
    d.ell(16, 9, 10.5, 2.2, "cloth");
    d.rect(25, 8, 2, 22, "wood"); d.ell(26, 5.5, 3, 3, "lens"); d.px(25, 4, "w");
  },
  ninja(d, u) {
    legs(d, "navy", "dmetal");
    d.ell(16, 22, 6.5, 5, "navy");
    panel(d, u);
    d.rect(10, 26, 12, 1, "cloth");
    d.ell(9, 22, 2, 3.5, "navy"); d.ell(23, 22, 2, 3.5, "navy");
    d.ell(16, 11, 7.5, 7, "navy");
    d.rect(9, 10, 14, 3, "skin");
    d.rect(12, 11, 2, 1, "w"); d.px(13, 11, "k"); d.rect(18, 11, 2, 1, "w"); d.px(19, 11, "k");
    d.rect(8, 7, 16, 2, "cloth"); d.rect(24, 7, 2, 1, "cloth"); d.rect(25, 8, 2, 1, "cloth"); d.rect(26, 9, 2, 1, "cloth");
    d.rect(10, 17, 12, 2, "cloth"); d.rect(6, 18, 4, 2, "cloth"); d.rect(4, 20, 3, 2, "cloth");
    d.rect(24, 12, 2, 9, "blade"); d.rect(22, 21, 6, 1, "gold"); d.rect(24, 22, 2, 2, "leather");
  },
  robot(d, u) {
    d.rect(11, 25, 4, 3, "dmetal"); d.rect(17, 25, 4, 3, "dmetal"); d.rect(10, 28, 6, 2, "metal"); d.rect(16, 28, 6, 2, "metal");
    d.rect(9, 18, 14, 8, "cloth");
    panel(d, u);
    d.rect(5, 18, 3, 7, "dmetal"); d.rect(24, 18, 3, 7, "dmetal");
    d.ell(6.5, 26, 2, 1.5, "metal"); d.ell(25.5, 26, 2, 1.5, "metal");
    d.rect(15, 3, 2, 2, "dmetal"); d.rect(14, 1, 4, 2, "acc");
    d.rect(8, 5, 16, 12, "metal"); [[8, 5], [23, 5], [8, 16], [23, 16]].forEach(([x, y]) => d.px(x, y, 0));
    d.rect(6, 8, 2, 5, "acc"); d.rect(24, 8, 2, 5, "acc");
    d.rect(10, 7, 12, 7, "shadow");
    d.rect(12, 9, 2, 2, "e"); d.rect(18, 9, 2, 2, "e"); d.rect(14, 12, 4, 1, "e");
  },
};

function render(g, pal) {
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    if (g[y][x]) continue;
    if ([[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => { const v = g[y + dy]?.[x + dx]; return v && v !== "o"; })) g[y][x] = "o";
  }
  const c = Object.assign(document.createElement("canvas"), { width: N, height: N });
  const ctx = c.getContext("2d");
  const same = (x, y, k) => g[y]?.[x] === k;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = g[y][x];
    if (!k) continue;
    const p = pal[k];
    if (typeof p === "string") ctx.fillStyle = p;
    else ctx.fillStyle = !same(x, y - 1, k) || !same(x - 1, y, k) ? p[0] : !same(x, y + 1, k) || !same(x + 1, y, k) ? p[2] : p[1];
    ctx.fillRect(x, y, 1, 1);
  }
  return c.toDataURL();
}

const cache = new Map();

export function heroSprite(u) {
  if (cache.has(u.id)) return cache.get(u.id);
  const disc = DISCIPLINES[u.disc[0]];
  const d = canvasGrid();
  CLASSES[disc.class](d, u);
  const url = render(d.g, { ...FIXED, cloth: ramp(disc.color), acc: ramp(COST[u.cost]), panel: mix(disc.color, INK, 0.62) });
  cache.set(u.id, url);
  return url;
}
