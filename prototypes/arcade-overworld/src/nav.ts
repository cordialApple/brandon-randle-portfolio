export interface Pt {
  x: number;
  z: number;
}

const G = 4;
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function findPath(from: Pt, to: Pt, blocked: (x: number, z: number) => boolean, w: number, h: number): Pt[] | null {
  const cols = Math.ceil(w / G);
  const rows = Math.ceil(h / G);
  const center = (c: number) => c * G + G / 2;
  const free = (cx: number, cz: number) => cx >= 0 && cz >= 0 && cx < cols && cz < rows && !blocked(center(cx), center(cz));

  const nearestFree = (p: Pt): [number, number] | null => {
    const bx = Math.floor(p.x / G);
    const bz = Math.floor(p.z / G);
    for (let r = 0; r < 12; r++)
      for (let dz = -r; dz <= r; dz++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          if (free(bx + dx, bz + dz)) return [bx + dx, bz + dz];
        }
    return null;
  };

  const s = nearestFree(from);
  const g = nearestFree(to);
  if (!s || !g) return null;
  const idx = (cx: number, cz: number) => cz * cols + cx;
  const prev = new Int32Array(cols * rows).fill(-1);
  const start = idx(s[0], s[1]);
  const goal = idx(g[0], g[1]);
  prev[start] = start;
  const queue = [start];
  for (let qi = 0; qi < queue.length && prev[goal] < 0; qi++) {
    const cur = queue[qi];
    const cx = cur % cols;
    const cz = (cur - cx) / cols;
    for (const [dx, dz] of STEPS) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (!free(nx, nz) || (dx && dz && (!free(cx + dx, cz) || !free(cx, cz + dz)))) continue;
      const n = idx(nx, nz);
      if (prev[n] >= 0) continue;
      prev[n] = cur;
      queue.push(n);
    }
  }
  if (prev[goal] < 0) return null;

  const cells: Pt[] = [];
  for (let c = goal; ; c = prev[c]) {
    cells.push({ x: center(c % cols), z: center(Math.floor(c / cols)) });
    if (c === start) break;
  }
  cells.reverse();
  cells[0] = { ...from };
  if (!blocked(to.x, to.z)) cells[cells.length - 1] = { ...to };

  const clear = (a: Pt, b: Pt) => {
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 2);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (blocked(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
    }
    return true;
  };
  const out: Pt[] = [cells[0]];
  let i = 0;
  while (i < cells.length - 1) {
    let j = cells.length - 1;
    while (j > i + 1 && !clear(cells[i], cells[j])) j--;
    out.push(cells[j]);
    i = j;
  }
  return out;
}
