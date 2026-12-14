export const TRACK_W = 100;
export const TRACK_H = 56;

export const POINTS = [
  [10, 52], [64, 52], [74, 42], [74, 34], [88, 34], [96, 26], [96, 10], [90, 4], [58, 4], [50, 12],
  [50, 20], [42, 28], [28, 28], [20, 20], [20, 10], [14, 4], [8, 4], [4, 10], [4, 46], [10, 52],
];

const SEGS = POINTS.slice(0, -1).map((a, i) => {
  const b = POINTS[i + 1];
  return { a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
});
let acc = 0;
for (const s of SEGS) {
  s.start = acc;
  acc += s.len;
}
export const LENGTH = acc;

export function pointAt(t) {
  const L = (((t % 1) + 1) % 1) * LENGTH;
  const s = SEGS.find((g) => L <= g.start + g.len) ?? SEGS[SEGS.length - 1];
  const u = (L - s.start) / s.len;
  return [s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u, Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0])];
}

export function project(x, y) {
  let best = { d: Infinity, t: 0 };
  for (const s of SEGS) {
    const dx = s.b[0] - s.a[0], dy = s.b[1] - s.a[1];
    const u = Math.max(0, Math.min(1, ((x - s.a[0]) * dx + (y - s.a[1]) * dy) / (s.len * s.len)));
    const px = s.a[0] + dx * u, py = s.a[1] + dy * u;
    const d = Math.hypot(x - px, y - py);
    if (d < best.d) best = { d, t: (s.start + u * s.len) / LENGTH };
  }
  return best;
}

export function svgPath(t0 = 0, t1 = 1, steps = 120) {
  const pts = [];
  for (let i = 0; i <= steps; i++) pts.push(pointAt(t0 + ((t1 - t0) * i) / steps));
  return pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join("");
}
