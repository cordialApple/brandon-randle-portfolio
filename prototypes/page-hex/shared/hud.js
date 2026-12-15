import "./hud.css";
import { ME, TRAITS } from "./data.js";
import { heroSprite } from "./sprites.js";

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

export function mountIdBar({ slot = "", level = 8 } = {}) {
  const bar = document.createElement("header");
  bar.className = "idbar";
  bar.innerHTML = `
    ${import.meta.env.PROD ? `<a class="back" href="/" aria-label="Back to the arcade">◂ ARCADE</a>` : `<a class="back" href="./index.html" aria-label="Full Stack Tactics: back to game select">◂ FULL STACK TACTICS</a>`}
    <div class="plate">
      <div class="portrait"><img src="${ME.headshot}" alt=""><span class="lvl" title="${level} projects on the board">Lv${level}</span></div>
      <div class="who"><b>${ME.name}</b><span><i class="school" style="font-style:normal">${ME.school} · Software Engineer / Data Scientist · </i><em>Open: ${ME.seeking.replace(" internship", "")}</em></span></div>
    </div>
    <div class="slot">${slot}</div>
    <nav class="links" aria-label="Brandon's profiles">
      <a class="primary" href="${ME.links.linkedin}" target="_blank" rel="noopener"><i>in</i><span>LinkedIn</span></a>
      <a href="${ME.links.github}" target="_blank" rel="noopener"><i>GH</i><span>GitHub</span></a>
      <a href="${ME.links.resume}" target="_blank" rel="noopener"><i>CV</i><span>Résumé</span></a>
      <a href="${ME.links.contact}"><i>@</i><span>Contact</span></a>
    </nav>`;
  document.body.prepend(bar);
  arcadeBridge(bar.querySelector(".back"), "◂ ARCADE");
  return bar;
}

const TIER = {
  inactive: { fill: "#111112", hi: "#4D4F50", icon: "#6a6a6a", rim: "#151A1B" },
  bronze: { fill: "#7A5A44", hi: "#8A6D5A", icon: "#27130A", rim: "#120E0E" },
  silver: { fill: "#88A1A0", hi: "#B3C4C6", icon: "#3f4c4e", rim: "#131515" },
  gold: { fill: "#AA9A55", hi: "#BEAD6F", icon: "#4d421e", rim: "#0E0A0A" },
};
let gid = 0;

function pixelRects(rows, x0, y0, px, color) {
  let s = "";
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c === "1") s += `<rect x="${x0 + x * px}" y="${y0 + y * px}" width="${px}" height="${px}" fill="${color}"/>`; }));
  return s;
}

function badgeSVG(traitKey, tier) {
  const t = TIER[tier], id = `bg${gid++}`;
  return `<svg viewBox="0 0 100 115" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.hi}"/><stop offset=".55" stop-color="${t.fill}"/></linearGradient></defs>
    <polygon points="50,3 96,29.5 96,85.5 50,112 4,85.5 4,29.5" fill="url(#${id})" stroke="${t.rim}" stroke-width="6"/>
    <polygon points="50,14 86,35 86,80 50,101 14,80 14,35" fill="none" stroke="${t.hi}" stroke-opacity=".35" stroke-width="2"/>
    ${pixelRects(TRAITS[traitKey].icon, 27.5, 35, 9, t.icon)}
  </svg>`;
}

export function badge(traitKey, tier, size = 36) {
  return `<span class="badge tier-${tier}" style="width:${size}px;height:${size * 1.15}px">${badgeSVG(traitKey, tier)}</span>`;
}

export function breakpoints(t) {
  return t.tiers.map(([at]) => at <= t.count ? `<b>${at}</b>` : at).join(" › ");
}

export function stars(n) {
  return `<span class="stars s${n}" aria-label="${n} star">${"<i></i>".repeat(n)}</span>`;
}

const spriteCache = new Map();

function paint(rows, pal) {
  const c = document.createElement("canvas");
  c.width = rows[0].length; c.height = rows.length;
  const g = c.getContext("2d");
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x, y, 1, 1); } }));
  return c;
}

export { heroSprite as unitSprite };

const CRYSTAL = [
  ".....o......",
  "....oeo.....",
  "....oeo..o..",
  "...oelvo.oeo",
  "...oelvo.oevo",
  "..oellvvooevo",
  "..oelvvvoelvo",
  "..oelvvvoelvo",
  ".oellvvvvelvo",
  ".oelvvvvvlvvo",
  ".oelvvvvvlvo.",
  ".oelvvvdvlvo.",
  "oellvvddvvvo.",
  "oelvvvddvvdo.",
  "oelvvdddvddo.",
  ".oodddddddo..",
  "...oooooooo..",
].map(r => r.padEnd(13, "."));

export function crystalSprite() {
  if (!spriteCache.has("_crystal")) spriteCache.set("_crystal", paint(CRYSTAL, { o: "#15162A", e: "#B58CFF", l: "#6A2BB0", v: "#440A73", d: "#23175A" }).toDataURL());
  return spriteCache.get("_crystal");
}

export function popText(layer, x, y, text, kind = "magic", { big = false, hold = 900 } = {}) {
  const el = document.createElement("div");
  el.className = `ctext ${kind}${big ? " big" : ""}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  layer.appendChild(el);
  if (reducedMotion) {
    setTimeout(() => el.remove(), hold + 900);
    return;
  }
  el.animate([
    { transform: "translate(-50%,-50%) scale(1.8)", opacity: 1, offset: 0 },
    { transform: "translate(-50%,-50%) scale(1)", opacity: 1, offset: 0.1 },
    { transform: "translate(-50%,-90%) scale(1)", opacity: 1, offset: 0.75 },
    { transform: "translate(-50%,-110%) scale(1)", opacity: 0, offset: 1 },
  ], { duration: 1300, easing: "linear", fill: "forwards" });
  setTimeout(() => el.remove(), 1400);
}

export const settle = (anim, ms = anim.effect.getTiming().duration + 60) => Promise.race([anim.finished, new Promise(r => setTimeout(r, ms))]);

export function wheelStepper(target, fn, gap = 450) {
  let last = 0, acc = 0;
  target.addEventListener("wheel", e => {
    const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    e.preventDefault();
    acc += d;
    const now = performance.now();
    if (Math.abs(acc) < 40 || now - last < gap) return;
    fn(Math.sign(acc));
    acc = 0;
    last = now;
  }, { passive: false });
}

export function arcadeBridge(backEl, label) {
  if (window.top === window) return;
  const back = () => parent.postMessage("arcade:back", "*");
  if (backEl) {
    backEl.textContent = label;
    backEl.title = "Back to the arcade";
    backEl.setAttribute("aria-label", "Back to the arcade");
    backEl.addEventListener("click", (e) => { e.preventDefault(); back(); });
  }
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector('[role="dialog"]:not([hidden]), .fight.on')) back();
  });
}
