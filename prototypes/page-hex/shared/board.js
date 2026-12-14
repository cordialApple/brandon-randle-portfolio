import { unitSprite, crystalSprite, stars, popText, reducedMotion, settle } from "./hud.js";

const COLS = 7, W = Math.sqrt(3), T = Math.PI / 4, SIN = Math.sin(T), COS = Math.cos(T);
const P = 2.6 * 12.5 * SIN;

export function createBoard(host, { units = [], foes = [], rows = 4, labels = "always", pad = 12, onPick, onHover } = {}) {
  host.classList.add("board");
  host.dataset.labels = labels;
  const cv = Object.assign(document.createElement("canvas"), { className: "floor" });
  const layer = Object.assign(document.createElement("div"), { className: "ulayer" });
  host.append(cv, layer);
  const ctx = cv.getContext("2d");
  const els = new Map();
  let lit = null, sel = null, shown = null, k = 1, ox = 0, oy = 0, dpr = 1;

  const local = (r, c) => ({ x: (c - (COLS - 1) / 2) * W + (r % 2 ? W / 2 : 0) - W / 4, y: ((rows - 1) / 2 - r) * 1.5 });
  const proj = (x, y) => { const s = P / (P + y * SIN); return { X: x * s, Y: -y * COS * s, s }; };
  const toScreen = (x, y) => { const p = proj(x, y); return { x: ox + p.X * k, y: oy + p.Y * k, s: p.s * k }; };
  const hexPts = (r, c, scale = 0.93) => {
    const o = local(r, c);
    return [...Array(6)].map((_, i) => { const a = Math.PI / 2 + i * Math.PI / 3; return toScreen(o.x + Math.cos(a) * scale, o.y + Math.sin(a) * scale); });
  };
  const halfX = (COLS / 2) * W + 0.7, halfY = ((rows - 1) * 1.5) / 2 + 1.5;

  function make(u, foe) {
    const b = document.createElement("button");
    b.className = "unit" + (foe ? " foe" : "");
    b.dataset.id = u.id;
    b.style.setProperty("--d", `${(-Math.random() * 1.4).toFixed(2)}s`);
    b.innerHTML = `${foe ? "" : stars(u.stars)}<span class="bars"><span class="hpbar"><b></b></span>${foe ? "" : `<span class="mana"><b></b></span>`}</span><img alt="" src="${foe ? crystalSprite() : unitSprite(u)}"><span class="tag">${foe ? u.label : u.short || u.name}</span>`;
    if (foe) b.tabIndex = -1;
    else {
      b.setAttribute("aria-label", `${u.name}: ${u.win}`);
      b.addEventListener("click", () => onPick?.(u.id));
      b.addEventListener("mouseenter", () => onHover?.(u.id));
      b.addEventListener("mouseleave", () => onHover?.(null));
      b.addEventListener("focus", () => onHover?.(u.id));
    }
    layer.appendChild(b);
    els.set(u.id, { el: b, u, foe });
  }
  units.forEach(u => make(u, false));
  foes.forEach(f => make(f, true));

  function layout() {
    const rect = host.getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(rect.width * dpr);
    cv.height = Math.round(rect.height * dpr);
    const corners = [[-halfX, -halfY], [halfX, -halfY], [-halfX, halfY], [halfX, halfY]].map(([x, y]) => proj(x, y));
    const minX = Math.min(...corners.map(p => p.X)), maxX = Math.max(...corners.map(p => p.X));
    const minY = Math.min(...corners.map(p => p.Y)), maxY = Math.max(...corners.map(p => p.Y));
    const head = 1.6;
    k = Math.min((rect.width - pad * 2) / (maxX - minX), (rect.height - pad * 2) / (maxY - minY + head));
    ox = rect.width / 2 - ((minX + maxX) / 2) * k;
    oy = pad + (head - minY) * k + ((rect.height - pad * 2) - (maxY - minY + head) * k) / 2;
    for (const { el, u, foe } of els.values()) {
      const o = local(...u.hex);
      const p = toScreen(o.x, o.y);
      const sw = Math.max(24, Math.round((W * p.s * (foe ? 0.62 : 0.92)) / 4) * 4);
      el.style.left = `${p.x}px`;
      el.style.top = `${p.y + 0.35 * p.s}px`;
      el.style.setProperty("--sw", `${sw}px`);
      el.style.setProperty("--bw", `${Math.round(sw * 0.95)}px`);
      el.style.zIndex = String(Math.round(p.y));
    }
    draw();
  }

  function poly(pts) {
    ctx.beginPath();
    pts.forEach((p, i) => ctx[i ? "lineTo" : "moveTo"](p.x * dpr, p.y * dpr));
    ctx.closePath();
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, cv.width, cv.height);
    const slab = [[-halfX, halfY], [halfX, halfY], [halfX, -halfY], [-halfX, -halfY]].map(([x, y]) => toScreen(x, y));
    const lip = 10 * (k / 40);
    poly([slab[3], slab[2], { x: slab[2].x, y: slab[2].y + lip }, { x: slab[3].x, y: slab[3].y + lip }]);
    ctx.fillStyle = "#1d1f42";
    ctx.fill();
    poly(slab);
    const g = ctx.createLinearGradient(slab[0].x * dpr, slab[0].y * dpr, slab[2].x * dpr, slab[3].y * dpr);
    g.addColorStop(0, "#3D3F82");
    g.addColorStop(0.55, "#4142A6");
    g.addColorStop(1, "#4D51B4");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = "#15162A";
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();

    ctx.save();
    poly(slab);
    ctx.clip();
    ctx.strokeStyle = "rgba(50,54,109,.55)";
    ctx.lineWidth = 1 * dpr;
    for (let y = -halfY; y <= halfY; y += 1.5) { const a = toScreen(-halfX, y), b = toScreen(halfX, y); ctx.beginPath(); ctx.moveTo(a.x * dpr, a.y * dpr); ctx.lineTo(b.x * dpr, b.y * dpr); ctx.stroke(); }
    for (let x = -halfX; x <= halfX; x += W * 1.5) { const a = toScreen(x, -halfY), b = toScreen(x, halfY); ctx.beginPath(); ctx.moveTo(a.x * dpr, a.y * dpr); ctx.lineTo(b.x * dpr, b.y * dpr); ctx.stroke(); }
    const ring = rad => [...Array(48)].map((_, i) => toScreen(Math.cos(i / 48 * Math.PI * 2) * rad, Math.sin(i / 48 * Math.PI * 2) * rad));
    ctx.shadowColor = "#6a4bd8";
    ctx.shadowBlur = 14 * dpr;
    ctx.strokeStyle = "rgba(69,46,162,.9)";
    ctx.lineWidth = 3 * dpr;
    poly(ring(rows > 4 ? 2.4 : 1.9)); ctx.stroke();
    ctx.lineWidth = 1.5 * dpr;
    poly(ring(rows > 4 ? 1.7 : 1.3)); ctx.stroke();
    ctx.restore();

    const entries = [...els.values()];
    for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) {
      const id = entries.find(e => e.u.hex[0] === r && e.u.hex[1] === c && (!shown || e.foe || shown.has(e.u.id)));
      const isFoeRow = rows > 4 && r < rows / 2;
      const on = id && !id.foe && ((lit && lit.has(id.u.id)) || sel === id.u.id);
      poly(hexPts(r, c));
      ctx.fillStyle = id ? "rgba(21,22,42,.28)" : "rgba(21,22,42,.10)";
      ctx.fill();
      if (on) {
        ctx.shadowColor = "#FFF3D6";
        ctx.shadowBlur = 12 * dpr;
        ctx.strokeStyle = "#FFF3D6";
        ctx.lineWidth = (sel === id.u.id ? 3 : 2.4) * dpr;
      } else {
        ctx.strokeStyle = isFoeRow ? "rgba(181,140,255,.28)" : "rgba(62,207,194,.45)";
        ctx.lineWidth = 1.4 * dpr;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    ctx.shadowColor = "#12D3F4";
    ctx.shadowBlur = 16 * dpr;
    ctx.fillStyle = "#12D3F4";
    [[0.3, 0.6, 1.1], [0.4, -0.2, 0.8], [0.28, -1, 0.6]].forEach(([dx, y, h]) => {
      const base = toScreen(-halfX + dx, y);
      const s = base.s;
      poly([{ x: base.x, y: base.y - h * s * 1.2 }, { x: base.x + 0.16 * s, y: base.y - 0.1 * s }, { x: base.x, y: base.y + 0.05 * s }, { x: base.x - 0.16 * s, y: base.y - 0.1 * s }]);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }

  const ro = new ResizeObserver(layout);
  ro.observe(host);
  layout();

  function feet(id) {
    const { el } = els.get(id);
    return { x: parseFloat(el.style.left), y: parseFloat(el.style.top), h: el.offsetHeight };
  }

  return {
    destroy() {
      ro.disconnect();
      cv.remove();
      layer.remove();
    },
    highlight(ids) {
      lit = ids ? new Set(ids) : null;
      for (const { el, u, foe } of els.values()) if (!foe) el.classList.toggle("dim", !!lit && !lit.has(u.id));
      draw();
    },
    select(id) {
      sel = id;
      for (const { el, u } of els.values()) el.classList.toggle("sel", u.id === id);
      draw();
    },
    show(ids) {
      shown = ids ? new Set(ids) : null;
      for (const { el, u, foe } of els.values()) if (!foe) el.hidden = !!shown && !shown.has(u.id);
      draw();
    },
    burst(id) {
      if (reducedMotion) return;
      const { x, y } = feet(id);
      const fx = Object.assign(document.createElement("div"), { className: "burst" });
      fx.style.left = `${x}px`;
      fx.style.top = `${y}px`;
      layer.appendChild(fx);
      fx.addEventListener("animationend", () => fx.remove(), { once: true });
    },
    resetFoes() {
      for (const { el, foe } of els.values()) if (foe) { el.classList.remove("dead", "targ"); el.querySelector(".hpbar b").style.width = "100%"; }
    },
    kill(foeId) {
      const e = els.get(foeId)?.el;
      if (!e) return;
      e.classList.add("dead");
      e.querySelector(".hpbar b").style.width = "0%";
    },
    async cast(id, foeId, text, { kind = "true", big = false } = {}) {
      const a = feet(id), b = feet(foeId);
      const foeEl = els.get(foeId).el, mana = els.get(id).el.querySelector(".mana b");
      foeEl.classList.add("targ");
      mana.style.setProperty("--mana", "100%");
      if (!reducedMotion) {
        const bolt = Object.assign(document.createElement("div"), { className: "bolt" });
        layer.appendChild(bolt);
        await settle(bolt.animate([
          { left: `${a.x}px`, top: `${a.y - a.h * 0.5}px`, opacity: 1 },
          { left: `${b.x}px`, top: `${b.y - b.h * 0.45}px`, opacity: 1 },
        ], { duration: 380, easing: "cubic-bezier(.3,0,.7,1)", fill: "forwards" }));
        bolt.remove();
      }
      mana.style.setProperty("--mana", "0%");
      foeEl.querySelector(".hpbar b").style.width = "0%";
      popText(layer, b.x, b.y - b.h - 8, text, kind, { big });
      setTimeout(() => foeEl.classList.add("dead"), reducedMotion ? 0 : 700);
    },
  };
}
