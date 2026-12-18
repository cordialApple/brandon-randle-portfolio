import { EXPERIENCE, TIMELINE } from "./data.js";
import { CSS } from "./pixel.js";

const E = TIMELINE.length;
export const NOW_X = TIMELINE.findIndex((t) => t.short === "NOW");
const MONO = '"Martian Mono Variable", ui-monospace, monospace';
const PX = '"Press Start 2P", monospace';
const end = (x) => (x.to === "now" ? NOW_X : x.to);

export function createExpChart(canvas, { compact = false, mini = false } = {}) {
  const ctx = canvas.getContext("2d");
  let d = null, hover = -1;

  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const narrow = compact || w < 640;
    d = mini
      ? { w, h, narrow: true, L: 4, R: w - 4, top: 6, bottom: 4 }
      : { w, h, narrow, L: compact ? 118 : narrow ? 112 : 230, R: w - (narrow ? 12 : 150), top: compact ? 18 : 14, bottom: compact ? 22 : 30 };
    d.lane = (d.h - d.top - d.bottom) / EXPERIENCE.length;
  }

  const X = (i) => d.L + (i * (d.R - d.L)) / (E - 1);

  function hatch(x0, x1, y0, h) {
    if (x1 <= x0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, y0, x1 - x0, h);
    ctx.clip();
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineWidth = 2;
    for (let x = x0 - h; x < x1; x += 10) {
      ctx.beginPath();
      ctx.moveTo(x, y0 + h);
      ctx.lineTo(x + h, y0);
      ctx.stroke();
    }
    ctx.restore();
  }

  function bar(x, y0, lh, alpha) {
    const a = X(x.from), b = X(end(x)), pad = mini ? (lh >= 6 ? 1 : 0) : Math.max(3, lh * 0.18), y = y0 + pad, bh = lh - pad * 2;
    ctx.globalAlpha = alpha;
    if (x.future) {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = x.color;
      ctx.lineWidth = 2;
      ctx.strokeRect(a + 1, y + 1, b - a - 2, bh - 2);
      ctx.setLineDash([]);
      ctx.fillStyle = x.color;
      ctx.globalAlpha = alpha * 0.35;
      ctx.fillRect(a, y, b - a, bh);
      ctx.globalAlpha = alpha;
    } else {
      ctx.fillStyle = x.color;
      ctx.fillRect(a, y, b - a, bh);
    }
    if (x.to === "now") {
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = x.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(b, y + bh / 2);
      ctx.lineTo(X(E - 1), y + bh / 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    const fs = Math.min(compact ? 9 : 11, bh - 3);
    ctx.font = `700 ${fs}px ${MONO}`;
    const label = compact ? x.dates : `${x.title.toUpperCase()}`;
    if (!mini && fs >= 7 && ctx.measureText(label).width + 10 < b - a) {
      ctx.fillStyle = x.future ? x.color : CSS.black;
      ctx.fillText(label, a + 5, y + bh / 2 + fs / 2 - 1);
    }
    ctx.globalAlpha = 1;
  }

  function draw(cursor) {
    if (!d) size();
    const { w, h, L, R, top, bottom, narrow, lane } = d;
    ctx.clearRect(0, 0, w, h);
    const cx = X(cursor), nearest = Math.round(cursor);

    for (let i = 0; i < E; i++) {
      ctx.strokeStyle = i === nearest ? CSS.gold : "#2c2c2c";
      ctx.lineWidth = i === nearest ? 2 : 1;
      ctx.setLineDash(i === nearest ? [] : [3, 5]);
      ctx.beginPath();
      ctx.moveTo(X(i), top);
      ctx.lineTo(X(i), h - bottom + 4);
      ctx.stroke();
    }
    ctx.setLineDash([2, 4]);
    ctx.strokeStyle = CSS.sky;
    ctx.beginPath();
    ctx.moveTo(X(NOW_X), top);
    ctx.lineTo(X(NOW_X), h - bottom + 4);
    ctx.stroke();
    ctx.setLineDash([]);

    EXPERIENCE.forEach((x, k) => {
      // a fixed 2px inset left phone-sized lanes (6px) with zero-height bars
      const inset = lane >= 10 ? 2 : lane * 0.18, y0 = top + k * lane + inset, lh = lane - inset * 2;
      ctx.fillStyle = k === hover ? "#161616" : "#0e0e0e";
      ctx.fillRect(L, y0, R - L, lh);
      hatch(L, X(x.from), y0, lh);
      if (x.to !== "now") hatch(X(end(x)), R, y0, lh);
      bar(x, y0, lh, mini ? 0.5 : 0.28);
      ctx.save();
      ctx.beginPath();
      ctx.rect(L, y0 - 4, cx - L, lh + 8);
      ctx.clip();
      bar(x, y0, lh, 1);
      ctx.restore();
      if (k === hover) {
        ctx.strokeStyle = CSS.white;
        ctx.lineWidth = 2;
        ctx.strokeRect(mini ? L : 1, y0, mini ? R - L : w - 2, lh);
      }
      const on = cursor >= x.from - 0.05 && cursor <= end(x) + 0.05;
      if (mini) return;
      ctx.fillStyle = on ? CSS.orange : "#9a4a1c";
      ctx.font = compact ? `7px ${PX}` : narrow ? `700 10px ${MONO}` : `9px ${PX}`;
      const one = lh < (compact ? 30 : 40);
      ctx.fillText(x.name, compact ? 8 : 10, one ? y0 + lh / 2 + 4 : y0 + lh / 2 - 3, L - 16);
      if (!one) {
        ctx.fillStyle = CSS.lite;
        ctx.font = `${narrow ? 9 : 11}px ${MONO}`;
        ctx.fillText(x.title.toLowerCase(), compact ? 8 : 10, y0 + lh / 2 + 13, L - 16);
      }
      if (!narrow) {
        ctx.fillStyle = on ? CSS.gold : "#555";
        ctx.font = `700 12px ${MONO}`;
        ctx.fillText(x.dates, R + 14, y0 + lh / 2 + 4, 132);
      }
    });

    if (!mini) {
    ctx.font = `${compact ? 6 : narrow ? 7 : 8}px ${PX}`;
    const placed = [];
    TIMELINE.map((ev, i) => {
      const tw = ctx.measureText(ev.short).width;
      return { i, s: ev.short, tw, x: Math.min(w - tw - 4, Math.max(L, X(i) - tw / 2)) };
    })
      .filter((t) => !narrow || t.i === nearest || t.i === 0 || t.i === E - 1)
      .sort((a, b) => (b.i === nearest) - (a.i === nearest))
      .forEach((t) => {
        if (placed.some((p) => t.x < p.x + p.tw + 4 && p.x < t.x + t.tw + 4)) return;
        placed.push(t);
        ctx.fillStyle = t.i === nearest ? CSS.gold : CSS.lite;
        ctx.fillText(t.s, t.x, h - (compact ? 7 : 10));
      });
    if (nearest !== NOW_X) {
      ctx.fillStyle = CSS.sky;
      ctx.fillText("NOW", X(NOW_X) - 10, top - 4);
    }
    }

    ctx.fillStyle = CSS.white;
    ctx.fillRect(cx - 1, top, 3, h - bottom - top + 4);
    if (mini) return;
    ctx.beginPath();
    ctx.moveTo(cx - 6, top - 8);
    ctx.lineTo(cx + 7, top - 8);
    ctx.lineTo(cx + 0.5, top + 2);
    ctx.fill();
  }

  function laneAt(e) {
    if (!d) return -1;
    const r = canvas.getBoundingClientRect();
    const k = Math.floor((e.clientY - r.top - d.top) / d.lane);
    return k >= 0 && k < EXPERIENCE.length ? k : -1;
  }

  function eventAt(e) {
    const r = canvas.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - d.L) / (d.R - d.L)) * (E - 1));
    return i >= 0 && i < E ? i : -1;
  }

  return {
    size, draw, laneAt, eventAt,
    setHover(k) { const changed = k !== hover; hover = k; return changed; },
  };
}
