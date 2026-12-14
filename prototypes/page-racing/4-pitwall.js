import { ID, THESIS, DISCIPLINES, SECTORS } from "./shared/data.js";
import { mountIdBar, ignoreKey, pageScrolls, wheelStepper } from "./shared/hud.js";
import { surface, flush, drawScene, fitPixelCanvas, trackBend, reducedMotion } from "./shared/pixel.js";

const N = SECTORS.length;
const BRIEFING = `BRIEFING · <b>${N}</b> RESULTS`;
const setCounter = mountIdBar(BRIEFING);
const $ = (id) => document.getElementById(id);
const drawer = $("drawer"), scrim = $("scrim"), scene = $("scene"), cv = $("cv");

$("thesis").textContent = THESIS;
$("driver").innerHTML = `
  <div class="nm"><span>P1</span>${ID.name.toUpperCase()}</div>
  <p><strong>${ID.role}.</strong> I build end-to-end: raw logs in, actionable analysis out.</p>
  <p>${ID.school}</p>
  <div><span class="seek">${ID.seeking.toUpperCase()}</span></div>`;
$("gears").innerHTML = DISCIPLINES.map((d) => `<div class="${d.id === "prescriptive" ? "on" : ""}"><b>${d.game}</b>${d.label}</div>`).join("");
$("rows").innerHTML = SECTORS.map((sx, i) => `<li><button aria-expanded="false" aria-controls="drawer" data-i="${i}">
  <kbd>${i + 1}</kbd><span class="metric">${sx.metric}</span><span class="title">${sx.title}</span><span class="go" aria-hidden="true">▸</span></button></li>`).join("");
$("cta").innerHTML = `
  <a class="cv" href="${ID.resume}" target="_blank" rel="noopener">Download résumé</a>
  <a class="li" href="${ID.linkedin}" target="_blank" rel="noopener">LinkedIn</a>
  <a href="mailto:${ID.email}">Email me</a>`;

const rows = [...document.querySelectorAll("#rows button")];
rows.forEach((b) => (b.onclick = () => open(+b.dataset.i)));

let current = -1, opener = null;

function open(i) {
  i = ((i % N) + N) % N;
  if (current < 0) opener = document.activeElement;
  current = i;
  const sx = SECTORS[i];
  drawer.innerHTML = `
    <div class="row"><span class="tag">${sx.code} · ${sx.name}</span><button class="x" id="dr-x">Esc ✕</button></div>
    <h3 class="px" id="dr-title">${sx.title}</h3>
    <div class="stack">${sx.where}</div>
    <div class="metric">${sx.metric}</div>
    <ul>${sx.lines.map((l) => `<li>${l}</li>`).join("")}</ul>
    <p class="stack">${sx.stack}</p>
    <div class="links-row"><a href="${sx.link.href}" target="_blank" rel="noopener">${sx.link.label} ↗</a><a href="${ID.resume}" target="_blank" rel="noopener">Résumé ↗</a></div>
    <div class="nav"><button id="dr-prev">← ${SECTORS[(i + N - 1) % N].name}</button><button id="dr-next">${SECTORS[(i + 1) % N].name} →</button></div>`;
  drawer.hidden = false;
  scrim.hidden = false;
  rows.forEach((b, j) => b.setAttribute("aria-expanded", String(j === i)));
  $("dr-x").onclick = close;
  $("dr-prev").onclick = () => open(i - 1);
  $("dr-next").onclick = () => open(i + 1);
  $("dr-x").focus({ preventScroll: true });
  setCounter(`RESULT <b>${i + 1}</b>/${N} · ${sx.name}`);
}

function close() {
  if (current < 0) return;
  current = -1;
  drawer.hidden = true;
  scrim.hidden = true;
  rows.forEach((b) => b.setAttribute("aria-expanded", "false"));
  setCounter(BRIEFING);
  opener?.focus?.({ preventScroll: true });
}

scrim.onclick = close;

addEventListener("keydown", (e) => {
  if (ignoreKey(e)) return;
  const k = e.key;
  if (/^[1-9]$/.test(k) && +k <= N) { e.preventDefault(); open(+k - 1); return; }
  if (k === "Escape") { close(); return; }
  if (current < 0) return;
  if (k === "ArrowRight" || k === "ArrowDown") { e.preventDefault(); open(current + 1); }
  if (k === "ArrowLeft" || k === "ArrowUp") { e.preventDefault(); open(current - 1); }
});

const wheelStep = wheelStepper((d) => {
  if (current >= 0) open(current + d);
  else open(d > 0 ? 0 : N - 1);
});
addEventListener("wheel", (e) => {
  if (pageScrolls() && current < 0) return;
  if (current >= 0 && drawer.scrollHeight > drawer.clientHeight && drawer.contains(e.target)) return;
  e.preventDefault();
  wheelStep(e.deltaY);
}, { passive: false });

let s, pos = 0, last = performance.now();
function resize() {
  const { w, h } = fitPixelCanvas(cv, scene, { targetH: 90 });
  s = surface(cv, w, h);
  paint(0);
}
function paint(f) {
  drawScene(s, { pos, bend: trackBend(pos), skyShift: pos * 0.5, carBob: reducedMotion.matches ? 0 : (f >> 3) & 1 });
  flush(s);
}
function loop(now) {
  pos += Math.min(0.05, (now - last) / 1000) * 24;
  last = now;
  paint(Math.floor(now / 16));
  if (!reducedMotion.matches) requestAnimationFrame(loop);
}
addEventListener("resize", resize);
resize();
if (!reducedMotion.matches) requestAnimationFrame(loop);
