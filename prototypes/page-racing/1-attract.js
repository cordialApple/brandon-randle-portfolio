import { ID, THESIS, SECTORS, EXPERIENCE, TIMELINE } from "./shared/data.js";
import { createExpChart } from "./shared/expchart.js";
import { mountIdBar, ignoreKey, pageScrolls, wheelStepper } from "./shared/hud.js";
import { surface, flush, drawScene, fitPixelCanvas, trackBend, reducedMotion } from "./shared/pixel.js";
import { svgPath, pointAt } from "./shared/track.js";

const SPACING = 240;
const CP = Array.from({ length: SECTORS.length + 2 }, (_, i) => i * SPACING);
const FINISH = CP[CP.length - 1];
const GATES = CP.slice(1).map((z, i, a) => ({ z, kind: i === a.length - 1 ? "finish" : "cp" }));
const READ_S = 7;
const CRUISE = 34;

const setCounter = mountIdBar();
const $ = (id) => document.getElementById(id);
const view = $("view"), cv = $("cv"), radio = $("radio"), banner = $("banner"), results = $("results");

const st = {
  pos: 0, vel: 0, auto: !reducedMotion.matches, paused: false, idx: -1, since: 0, time: 0,
  throttle: 0, skyShift: 0, frame: 0, resultsShown: false,
};
let s;

function resize() {
  const { w, h } = fitPixelCanvas(cv, view, { targetH: 172 });
  s = surface(cv, w, h);
  render();
}

const lap = svgPath();
$("mini").innerHTML = `
  <path d="${lap}" fill="none" stroke="#fcfcfc" stroke-width="5" stroke-linejoin="round"/>
  <path d="${lap}" fill="none" stroke="#080808" stroke-width="2.4" stroke-linejoin="round"/>
  ${CP.slice(1, -1).map((z) => { const [x, y] = pointAt(z / FINISH); return `<rect x="${x - 1.6}" y="${y - 1.6}" width="3.2" height="3.2" fill="#f85808"/>`; }).join("")}
  <rect x="8" y="49" width="4" height="6" fill="#fcfcfc"/>
  <rect id="mini-dot" width="5" height="5" fill="#f8b800" stroke="#080808" stroke-width="1"/>`;
const dot = $("mini-dot");

const expcv = $("expcv"), expread = $("expread");
const exp = createExpChart(expcv, { mini: true });
let expX = -1;
function drawExp() {
  const x = (Math.min(st.pos, FINISH) / FINISH) * (TIMELINE.length - 1);
  if (Math.abs(x - expX) < 0.004) return;
  expX = x;
  exp.draw(x);
}
function readout(k) {
  expread.hidden = k < 0;
  if (k < 0) return;
  const x = EXPERIENCE[k];
  expread.innerHTML = `<b>${x.title}</b> · ${x.org} · ${x.dates}<br>${x.lines[0]}<br><span style="color:var(--sky)">Click to open the dash</span>`;
}
expcv.addEventListener("pointermove", (e) => {
  const k = exp.laneAt(e);
  if (exp.setHover(k)) { readout(k); exp.draw(expX); }
});
expcv.addEventListener("pointerleave", () => { if (exp.setHover(-1)) { readout(-1); exp.draw(expX); } });
const openDash = () => { location.href = import.meta.env.PROD ? "/play/racing/dash/" : "./3-telemetry.html"; };
$("exp").addEventListener("click", openDash);
$("exp").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); openDash(); } });

function grid() {
  return `
    <div class="head"><span class="tag">GRID · DRIVER</span><span class="where">${ID.role}</span></div>
    <h2 class="px">${ID.name.toUpperCase()}</h2>
    <p class="thesis">${THESIS}</p>
    <ul><li>${ID.school}</li><li>${ID.seeking}. This track: prescriptive analytics, end-to-end data.</li></ul>
    <div class="links-row"><a href="${ID.resume}" target="_blank" rel="noopener">Résumé (PDF)</a><a href="${ID.linkedin}" target="_blank" rel="noopener">LinkedIn</a></div>`;
}

function sector(sx, i) {
  return `
    <div class="head"><span class="tag">${sx.code} · ${sx.name}</span><span class="where">${sx.where}</span></div>
    <h2 class="px">${sx.title}</h2>
    <div class="metric">${sx.metric}</div>
    <ul>${sx.lines.map((l) => `<li>${l}</li>`).join("")}</ul>
    <p class="stack">${sx.stack}</p>
    <div class="links-row"><a href="${sx.link.href}" target="_blank" rel="noopener">${sx.link.label} ↗</a>${i === SECTORS.length - 1 ? `<a href="${ID.resume}" target="_blank" rel="noopener">Résumé (PDF) ↗</a>` : ""}</div>`;
}

function showCard(idx) {
  if (idx >= CP.length - 1) {
    openResults();
    return;
  }
  radio.innerHTML = `<div class="card-in">${idx === 0 ? grid() : sector(SECTORS[idx - 1], idx - 1)}</div>`;
  setCounter(idx === 0 ? "GRID · <b>LAP 1</b>/1" : `SECTOR <b>${idx}</b>/${SECTORS.length} · LAP 1/1`);
}

function openResults() {
  if (!results.hidden) return;
  st.resultsShown = true;
  st.auto = false;
  st.vel = 0;
  setCounter("<b>FINISH</b> · RESULTS");
  results.innerHTML = `<div class="inner">
    <div class="flag"></div>
    <h2 class="px" id="res-title">RACE RESULTS</h2>
    <p>${ID.name} · ${ID.role}. ${ID.seeking}.</p>
    <p class="thesis" style="border-left:4px solid var(--orange);padding-left:12px">${THESIS}</p>
    <table><thead><tr><th>SECTOR</th><th>RESULT</th><th>WHAT</th><th class="stackcol">STACK</th></tr></thead><tbody>
    ${SECTORS.map((sx) => `<tr><td class="pos">${sx.code}<br>${sx.name}</td><td><span class="metric">${sx.metric}</span></td>
      <td><strong>${sx.title}</strong><br>${sx.lines[0]}<br><a href="${sx.link.href}" target="_blank" rel="noopener" style="color:var(--sky)">${sx.link.label} ↗</a></td>
      <td class="stackcol stack">${sx.stack}</td></tr>`).join("")}
    </tbody></table>
    <div class="cta">
      <a class="cv" href="${ID.resume}" target="_blank" rel="noopener">Download résumé</a>
      <a class="li" href="${ID.linkedin}" target="_blank" rel="noopener">LinkedIn</a>
      <a href="${ID.github}" target="_blank" rel="noopener">GitHub</a>
      <a href="mailto:${ID.email}">${ID.email}</a>
      <button id="replay">↺ Replay  (Esc to close)</button>
    </div>
    <div class="flag" style="margin-top:24px"></div></div>`;
  results.hidden = false;
  const replay = $("replay");
  replay.onclick = () => { closeResults(); jumpTo(0); st.auto = !reducedMotion.matches; };
  replay.focus({ preventScroll: true });
}

function closeResults() {
  results.hidden = true;
  st.resultsShown = false;
  if (st.pos >= FINISH) st.pos = FINISH - 0.01;
  st.idx = -1;
}

function currentIdx() {
  let i = 0;
  while (i + 1 < CP.length && st.pos >= CP[i + 1] - 0.001) i++;
  return i;
}

function jumpTo(i) {
  i = Math.max(0, Math.min(CP.length - 1, i));
  st.pos = CP[i] + (i === CP.length - 1 ? 0 : 0.01);
  st.vel = 0;
  tick(0);
}

function takeControl() {
  if (!st.auto) return;
  st.auto = false;
  updateChrome();
}

function bannerText() {
  if (st.paused) return "PAUSED · SPACE TO RESUME";
  if (st.auto) return "DEMO PLAY · ANY KEY TAKES CONTROL";
  if (reducedMotion.matches) return "← → OR SCROLL: NEXT FACT";
  return "YOU HAVE CONTROL · ↑ DRIVE · A AUTOPILOT";
}

function updateChrome() {
  $("g-auto").classList.toggle("on", st.auto);
  $("g-man").classList.toggle("on", !st.auto);
  $("b-pause").querySelector("span").textContent = st.paused ? "Resume" : "Pause";
  banner.classList.toggle("blink", st.auto && !st.paused);
  banner.textContent = bannerText();
}

function render() {
  if (!s) return;
  const bend = trackBend(st.pos);
  drawScene(s, {
    pos: st.pos, bend, skyShift: st.skyShift, gates: GATES,
    carBob: !reducedMotion.matches && Math.abs(st.vel) > 1 && (st.frame >> 2) & 1 ? 1 : 0,
    carDx: -bend * s.w * 0.04,
  });
  flush(s);
  const [x, y] = pointAt(Math.min(st.pos, FINISH - 0.01) / FINISH);
  dot.setAttribute("x", (x - 2.5).toFixed(2));
  dot.setAttribute("y", (y - 2.5).toFixed(2));
  drawExp();
}

function tick(dt) {
  if (!st.paused && !st.resultsShown) {
    const target = st.auto ? (st.since < READ_S ? 5 : CRUISE) : st.throttle;
    st.vel += (target - st.vel) * Math.min(1, dt * 1.6);
    st.pos = Math.max(0, Math.min(FINISH, st.pos + st.vel * dt));
    st.skyShift += trackBend(st.pos) * st.vel * dt * 0.6;
    st.since += dt;
    if (Math.abs(st.vel) > 0.5) st.time += dt;
  }
  const idx = currentIdx();
  if (idx !== st.idx) {
    st.idx = idx;
    st.since = 0;
    showCard(idx);
  }
  render();
}

// the arcade preloads this page in a hidden frame, which browsers keep animating
const onStage = () => {
  try { return !window.frameElement || frameElement.classList.contains("show"); } catch { return true; }
};

let last = performance.now();
function loop(now) {
  if (!onStage()) {
    last = now;
    setTimeout(() => requestAnimationFrame(loop), 100);
    return;
  }
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  st.frame++;
  tick(dt);
  if (!reducedMotion.matches) requestAnimationFrame(loop);
}

function scrub(d) {
  st.pos = Math.max(0, Math.min(FINISH - 0.01, st.pos + d));
}

function step(d) {
  if (!results.hidden) closeResults();
  jumpTo(currentIdx() + d);
}

function togglePause() {
  st.paused = !st.paused;
  updateChrome();
}

function setAuto(on) {
  if (reducedMotion.matches || st.auto === on) return;
  st.auto = on;
  st.paused = false;
  st.since = READ_S;
  updateChrome();
}

function toggleAuto() {
  if (reducedMotion.matches) return;
  st.auto = !st.auto;
  st.paused = false;
  st.since = READ_S;
  updateChrome();
}

addEventListener("keydown", (e) => {
  if (ignoreKey(e)) return;
  const k = e.key;
  if (k === "Escape") { if (!results.hidden) closeResults(); return; }
  if (k === "Tab" || k === "Enter") return;
  if (k === "r" || k === "R") { openResults(); return; }
  if (!results.hidden) return;
  if (k === " ") { e.preventDefault(); togglePause(); return; }
  if (k === "a" || k === "A") { toggleAuto(); return; }
  if (k === "ArrowRight" || k === "n") { e.preventDefault(); step(1); return; }
  if (k === "ArrowLeft" || k === "p") { e.preventDefault(); step(-1); return; }
  if (reducedMotion.matches && (k === "ArrowDown" || k === "ArrowUp")) { e.preventDefault(); step(k === "ArrowDown" ? 1 : -1); return; }
  takeControl();
  if (k === "ArrowUp" || k === "w") { e.preventDefault(); st.throttle = CRUISE; }
  if (k === "ArrowDown" || k === "s") { e.preventDefault(); st.throttle = -18; }
});
addEventListener("keyup", (e) => {
  if (["ArrowUp", "ArrowDown", "w", "s"].includes(e.key)) st.throttle = 0;
});

const wheelStep = wheelStepper(step, { threshold: 120, lockMs: 0 });
addEventListener("wheel", (e) => {
  if (!results.hidden) return;
  if (pageScrolls() && !view.contains(e.target)) return;
  if (e.target.closest("#exp, #radio")) return;
  e.preventDefault();
  if (reducedMotion.matches) {
    wheelStep(e.deltaY);
    return;
  }
  takeControl();
  st.paused = false;
  scrub(e.deltaY * 0.12);
  st.vel = 0;
  updateChrome();
}, { passive: false });

let touchY = null;
view.addEventListener("pointerdown", (e) => { if (e.target.closest("#exp, .gear")) return; touchY = e.clientY; takeControl(); });
addEventListener("pointerup", () => { touchY = null; });
view.addEventListener("pointermove", (e) => {
  if (touchY === null || e.pointerType === "mouse") return;
  scrub((touchY - e.clientY) * 0.4);
  touchY = e.clientY;
  if (reducedMotion.matches) tick(0);
});

$("g-auto").onclick = () => setAuto(true);
$("g-man").onclick = () => setAuto(false);
$("b-prev").onclick = () => step(-1);
$("b-next").onclick = () => step(1);
$("b-pause").onclick = togglePause;
$("b-auto").onclick = toggleAuto;
$("b-res").onclick = openResults;
results.addEventListener("click", (e) => { if (e.target === results) closeResults(); });

addEventListener("resize", () => { exp.size(); expX = -1; resize(); });
const refit = () => { exp.size(); expX = -1; render(); };
document.fonts.ready.then(refit);
document.fonts.addEventListener("loadingdone", refit);
reducedMotion.addEventListener("change", () => location.reload());
updateChrome();
exp.size();
resize();
tick(0);
if (!reducedMotion.matches) requestAnimationFrame(loop);
