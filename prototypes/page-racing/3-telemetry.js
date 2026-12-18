import { ID, THESIS, TIMELINE, EXPERIENCE, RESUMES } from "./shared/data.js";
import { createExpChart } from "./shared/expchart.js";
import { mountIdBar, ignoreKey } from "./shared/hud.js";
import { surface, flush, drawScene, fitPixelCanvas, trackBend, reducedMotion } from "./shared/pixel.js";

const E = TIMELINE.length;

const setCounter = mountIdBar();
const $ = (id) => document.getElementById(id);
const chcv = $("chcv"), cam = $("cam"), camcv = $("camcv"), log = $("log");
const exp = createExpChart(chcv);
const byExp = Object.fromEntries(EXPERIENCE.map((x) => [x.id, x]));
$("thesis").textContent = THESIS;
const ledColor = (i) => {
  if (i < 3) return "g";
  return i < 6 ? "y" : "b";
};
$("leds").innerHTML = TIMELINE.map((_, i) => `<i class="${ledColor(i)}"></i>`).join("");
$("scroller").innerHTML = TIMELINE.map(() => `<div class="snap"></div>`).join("");

const st = { x: 0, target: 0, active: -1, camPos: 0, lastScroll: 0, drawn: false };
let cs;

function stepY() {
  return document.querySelector(".snap").offsetHeight;
}

function sizeCam() {
  if (!cam.offsetWidth) return;
  const { w, h } = fitPixelCanvas(camcv, cam, { targetH: 60 });
  cs = surface(camcv, w, h);
  drawScene(cs, { pos: st.camPos, bend: trackBend(st.camPos) });
  flush(cs);
}

const drawChart = () => exp.draw(st.x);
const resumeOf = (x) => (x.linkedin ? { label: "LinkedIn", href: ID.linkedin } : RESUMES[x.resume] || { label: "Résumé", href: ID.resume });

function eventLinks(ev, x) {
  if (ev.cta) return `<div class="cta"><a class="cv" href="${ID.resume}" target="_blank" rel="noopener">Résumé (PDF)</a><a class="li" href="${ID.linkedin}" target="_blank" rel="noopener">LinkedIn</a><a href="mailto:${ID.email}">${ID.email}</a></div>`;
  if (x) return `<div class="links-row"><a href="${resumeOf(x).href}" target="_blank" rel="noopener">Experience on ${x.linkedin ? "LinkedIn" : "résumé"} ↗</a></div>`;
  return "";
}

function renderEvent(i) {
  const ev = TIMELINE[i];
  const x = ev.exp ? byExp[ev.exp] : null;
  $("date").textContent = ev.date;
  $("evn").textContent = `EVENT ${String(i + 1).padStart(2, "0")}/${String(E).padStart(2, "0")}`;
  $("evtitle").textContent = ev.title;
  [...$("leds").children].forEach((led, j) => led.classList.toggle("on", j <= i));
  log.innerHTML = `
    <div class="row"><span class="tag">${ev.date}</span>${x ? `<span class="stack">${x.org} · ${x.dates}</span>` : ""}</div>
    ${x ? `<ul class="pts">${x.lines.map((l) => `<li>${l}</li>`).join("")}</ul>` : `<p>${ev.text}</p>`}
    ${eventLinks(ev, x)}`;
  setCounter(`T <b>${ev.short}</b> · EVENT ${i + 1}/${E}`);
}

function readScroll() {
  st.target = Math.max(0, Math.min(E - 1, scrollY / stepY()));
}

function frame(now) {
  const reduce = reducedMotion.matches;
  const prevX = st.x;
  st.x = reduce ? Math.round(st.target) : st.x + (st.target - st.x) * 0.35;
  if (Math.abs(st.target - st.x) < 0.002) st.x = st.target;
  const nearest = Math.round(st.x);
  if (nearest !== st.active) {
    st.active = nearest;
    renderEvent(nearest);
  }
  if (prevX !== st.x || !st.drawn) { drawChart(); st.drawn = true; }
  if (cs && !reduce) {
    const v = Math.abs(scrollY - st.lastScroll);
    st.lastScroll = scrollY;
    st.camPos += 0.6 + v * 0.06;
    drawScene(cs, { pos: st.camPos, bend: trackBend(st.camPos), skyShift: st.camPos * 0.4, carBob: (now >> 7) & 1 });
    flush(cs);
  }
  requestAnimationFrame(frame);
}

function scrollToEvent(i) {
  st.target = i;
  scrollTo({ top: i * stepY(), behavior: reducedMotion.matches ? "auto" : "smooth" });
}

function go(d) {
  scrollToEvent(Math.max(0, Math.min(E - 1, Math.round(st.target) + d)));
}

addEventListener("keydown", (e) => {
  if (ignoreKey(e)) return;
  if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
});
const toRace = () => { location.href = import.meta.env.PROD ? "/play/racing/" : "./1-attract.html"; };
cam.addEventListener("click", toRace);
cam.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toRace(); } });
$("prev").onclick = () => go(-1);
$("next").onclick = () => go(1);
chcv.addEventListener("click", (e) => {
  const k = exp.laneAt(e);
  if (k >= 0) { open(resumeOf(EXPERIENCE[k]).href, "_blank", "noopener"); return; }
  const i = exp.eventAt(e);
  if (i >= 0) scrollToEvent(i);
});
chcv.addEventListener("pointermove", (e) => {
  const k = exp.laneAt(e);
  chcv.style.cursor = k >= 0 ? "pointer" : "default";
  chcv.title = k >= 0 ? `${EXPERIENCE[k].title}, ${EXPERIENCE[k].org}: open on ${EXPERIENCE[k].linkedin ? "LinkedIn" : "résumé"}` : "";
  if (exp.setHover(k)) drawChart();
});
chcv.addEventListener("pointerleave", () => { if (exp.setHover(-1)) drawChart(); });

addEventListener("scroll", readScroll, { passive: true });
addEventListener("resize", () => { exp.size(); sizeCam(); readScroll(); st.drawn = false; });
document.fonts.ready.then(() => { st.drawn = false; });
document.fonts.addEventListener("loadingdone", () => { st.drawn = false; });
exp.size();
sizeCam();
readScroll();
requestAnimationFrame(frame);
