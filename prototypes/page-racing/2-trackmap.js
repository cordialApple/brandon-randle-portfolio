import { ID, SECTORS } from "./shared/data.js";
import { mountIdBar, ignoreKey, pageScrolls, wheelStepper } from "./shared/hud.js";
import { surface, flush, blit, C, CAR_TOP, reducedMotion } from "./shared/pixel.js";
import { project, pointAt, LENGTH } from "./shared/track.js";

const N = SECTORS.length;
const BOX = { x: -6, y: -6, w: 112, h: 68 };
const ROAD_HW = 2.5;
const AUTO_MS = 8000;

const setCounter = mountIdBar();
const $ = (id) => document.getElementById(id);
const map = $("map"), cv = $("cv"), readout = $("readout"), splits = $("splits"), autoBtn = $("autolap");

const rot = (spr) => ({
  w: spr.h, h: spr.w,
  px: Array.from({ length: spr.w * spr.h }, (_, i) => spr.px[(spr.h - 1 - (i % spr.h)) * spr.w + Math.floor(i / spr.h)]),
});
const CARS = [CAR_TOP];
for (let i = 1; i < 4; i++) CARS.push(rot(CARS[i - 1]));

const st = { active: 0, carT: 0.5 / N, anim: null, auto: false, autoTimer: 0 };
let s, scale, bases = [];

function buildBases() {
  const { w, h } = s;
  const info = new Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const tx = BOX.x + ((x + 0.5) * BOX.w) / w, ty = BOX.y + ((y + 0.5) * BOX.h) / h;
      info[y * w + x] = project(tx, ty);
    }
  const px = BOX.w / w;
  const lines = Array.from({ length: N }, (_, k) => (k * LENGTH) / N);
  const lineTol = Math.max(0.7, px * 0.9), edgeW = Math.max(0.7, px), dashW = Math.max(0.3, px * 0.5);
  bases = SECTORS.map((_, active) => {
    const buf = new Uint32Array(w * h);
    for (let i = 0; i < buf.length; i++) {
      const p = info[i], x = i % w, y = (i / w) | 0;
      if (p.d >= ROAD_HW) {
        const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
        buf[i] = n - Math.floor(n) < 0.05 ? C.grassDark : C.grass;
        continue;
      }
      const along = p.t * LENGTH;
      const sec = Math.min(N - 1, Math.floor(p.t * N));
      const nearLine = lines.some((l) => Math.abs(along - l) < lineTol);
      if (nearLine) buf[i] = (x + y) & 1 ? C.black : C.white;
      else if (p.d > ROAD_HW - edgeW) buf[i] = sec === active ? C.gold : C.edge;
      else if (p.d < dashW && Math.floor(along / 2) & 1) buf[i] = sec === active ? C.gold : C.white;
      else buf[i] = sec === active ? C.road : C.gray;
    }
    return buf;
  });
}

function resize() {
  const r = map.getBoundingClientRect();
  scale = r.width > 700 ? 4 : 2;
  const w = Math.floor(r.width / scale) - 2;
  const h = Math.round((w * BOX.h) / BOX.w);
  s = surface(cv, w, h);
  cv.style.width = `${w * scale}px`;
  cv.style.height = `${h * scale}px`;
  cv.style.margin = "0 auto";
  buildBases();
  placePins();
  draw();
}

function toPct(x, y) {
  return [((x - BOX.x) / BOX.w) * 100, ((y - BOX.y) / BOX.h) * 100];
}

function placePins() {
  map.querySelectorAll(".pin").forEach((p) => p.remove());
  SECTORS.forEach((sx, i) => {
    const [x, y] = pointAt((i + 0.5) / N);
    const dx = x - 50, dy = y - 28, len = Math.hypot(dx, dy) || 1;
    const [lx, ly] = toPct(x + (dx / len) * 6.5, y + (dy / len) * 6.5);
    const b = document.createElement("button");
    b.className = "pin";
    b.textContent = sx.code;
    b.style.left = `${Math.min(95, Math.max(5, lx))}%`;
    b.style.top = `${Math.min(92, Math.max(8, ly))}%`;
    b.setAttribute("aria-label", `${sx.code} ${sx.name}: ${sx.title}`);
    b.setAttribute("aria-current", String(i === st.active));
    b.onclick = () => pick(i);
    map.appendChild(b);
  });
}

function draw() {
  s.buf.set(bases[st.active]);
  const [x, y, ang] = pointAt(st.carT);
  const spr = CARS[((Math.round((ang + Math.PI / 2) / (Math.PI / 2)) % 4) + 4) % 4];
  blit(s, spr, ((x - BOX.x) / BOX.w) * s.w - spr.w / 2, ((y - BOX.y) / BOX.h) * s.h - spr.h / 2);
  flush(s);
}

function segClass(i) {
  if (i === st.active) return "on";
  return i < st.active ? "done" : "";
}

function renderReadout() {
  const sx = SECTORS[st.active];
  const last = st.active === N - 1;
  readout.innerHTML = `<div class="swap">
    <div class="row"><span class="tag">${sx.code} · ${sx.name}</span><span class="where">${st.active + 1}/${N}</span></div>
    <div class="bar" aria-hidden="true">${SECTORS.map((_, i) => `<i class="${segClass(i)}"></i>`).join("")}</div>
    <h2 class="px">${sx.title}</h2>
    <div class="where">${sx.where}</div>
    <div class="metric">${sx.metric}</div>
    <ul>${sx.lines.map((l) => `<li>${l}</li>`).join("")}</ul>
    <p class="stack">${sx.stack}</p>
    <div class="links-row"><a href="${sx.link.href}" target="_blank" rel="noopener">${sx.link.label} ↗</a></div>
    <div class="nav">
      <button data-go="-1">← ${st.active ? SECTORS[st.active - 1].name : SECTORS[N - 1].name}</button>
      ${last
        ? `<a class="cv" href="${ID.resume}" target="_blank" rel="noopener">Finish: résumé ↗</a>`
        : `<button data-go="1">${SECTORS[st.active + 1].name} →</button>`}
    </div></div>`;
  readout.querySelectorAll("[data-go]").forEach((b) => (b.onclick = () => pick(st.active + +b.dataset.go)));
  splits.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-current", String(i === st.active)));
  map.querySelectorAll(".pin").forEach((b, i) => b.setAttribute("aria-current", String(i === st.active)));
  setCounter(`SECTOR <b>${st.active + 1}</b>/${N} · ${sx.name}`);
}

function select(i) {
  i = ((i % N) + N) % N;
  const from = st.carT;
  let to = (i + 0.5) / N;
  if (to <= from) to += 1;
  st.active = i;
  renderReadout();
  if (reducedMotion.matches) {
    st.carT = to % 1;
    draw();
    return;
  }
  const t0 = performance.now(), dur = 380 + 520 * Math.min(1, (to - from) * 1.2);
  st.anim = { from, to, t0, dur };
  requestAnimationFrame(function frame(now) {
    if (st.anim?.t0 !== t0) return;
    const u = Math.min(1, (now - t0) / dur);
    const e = u < 0.5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2;
    st.carT = (from + (to - from) * e) % 1;
    draw();
    if (u < 1) requestAnimationFrame(frame);
    else st.anim = null;
  });
}

const step = (d) => select(st.active + d);

function pick(i) {
  stopAuto();
  select(i);
}

function stopAuto() {
  st.auto = false;
  clearInterval(st.autoTimer);
  autoBtn.setAttribute("aria-pressed", "false");
  autoBtn.textContent = "▶ Auto lap";
}

autoBtn.onclick = () => {
  if (st.auto) return stopAuto();
  st.auto = true;
  autoBtn.setAttribute("aria-pressed", "true");
  autoBtn.textContent = "❚❚ Auto lap";
  step(1);
  st.autoTimer = setInterval(() => step(1), AUTO_MS);
};

splits.innerHTML = SECTORS.map((sx) => `<button><b>${sx.code}</b>${sx.name}</button>`).join("");
splits.querySelectorAll("button").forEach((b, i) => (b.onclick = () => pick(i)));

cv.addEventListener("click", (e) => {
  const r = cv.getBoundingClientRect();
  const p = project(BOX.x + ((e.clientX - r.left) / r.width) * BOX.w, BOX.y + ((e.clientY - r.top) / r.height) * BOX.h);
  if (p.d < 7) pick(Math.min(N - 1, Math.floor(p.t * N)));
});

addEventListener("keydown", (e) => {
  if (ignoreKey(e)) return;
  const k = e.key;
  let to = null;
  if (k === "ArrowRight" || k === "ArrowDown") to = st.active + 1;
  else if (k === "ArrowLeft" || k === "ArrowUp") to = st.active - 1;
  else if (k === "Home") to = 0;
  else if (k === "End") to = N - 1;
  else if (/^[1-9]$/.test(k) && +k <= N) to = +k - 1;
  if (to === null) return;
  e.preventDefault();
  pick(to);
});

const wheelStep = wheelStepper((d) => pick(st.active + d));
addEventListener("wheel", (e) => {
  if (pageScrolls() && !map.contains(e.target)) return;
  e.preventDefault();
  wheelStep(e.deltaY);
}, { passive: false });

addEventListener("resize", resize);
resize();
renderReadout();
