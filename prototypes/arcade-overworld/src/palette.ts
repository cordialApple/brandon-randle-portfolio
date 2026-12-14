export const PAL = {
  void: "#000000",
  snow: "#525FBA",
  snowAlt: "#485AC4",
  snowLight: "#5B67C6",
  floor: "#484AA9",
  path: "#4142A6",
  pathDeep: "#3D3F82",
  mid1: "#4D51B4",
  mid3: "#3D3F82",
  mid4: "#32366D",
  hi: "#6863CF",
  sh1: "#282A56",
  sh2: "#22223E",
  sh3: "#15162A",
  cyan: "#12D3F4",
  cyanDeep: "#0B8FB8",
  violet: "#440A73",
  violet2: "#32137C",
  violet3: "#23175A",
  rune: "#452EA2",
  red: "#B22029",
  redHot: "#F85838",
  gold: "#F8B800",
  goldLight: "#F8D878",
  pillar: "#23263C",
  rock: "#161A2D",
  white: "#F0F0FF",
  lav: "#B8B8F8",
} as const;

export function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

export function px(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w = 1, h = 1): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function drawArt(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  map: Record<string, string>,
  ox: number,
  oy: number,
  mirror = false,
): void {
  for (let y = 0; y < rows.length; y++) {
    const row = rows[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[mirror ? row.length - 1 - x : x];
      const col = map[ch];
      if (col) px(ctx, col, ox + x, oy + y);
    }
  }
}
