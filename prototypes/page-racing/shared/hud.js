import { ID } from "./data.js";

const BACK = import.meta.env.PROD ? { href: "/", label: "Back to the arcade" } : { href: "./", label: "All racing layouts" };

export function mountIdBar(counterHtml = "") {
  const bar = document.querySelector("[data-idbar]");
  bar.classList.add("idbar");
  bar.setAttribute("aria-label", "Brandon Randle: profile links");
  bar.innerHTML = `
    <div class="id-who">
      <a class="id-back" href="${BACK.href}" title="${BACK.label}" aria-label="${BACK.label}">&lt;</a>
      <span class="id-p1" aria-hidden="true">P1</span>
      <span class="id-txt"><span class="id-name"><span class="full">BRANDON RANDLE</span><span class="short">${ID.short}</span></span>
      <span class="id-sub">CS + Math @ LSU · Software Engineer / Data Scientist · Open: Summer 2027</span><span class="id-open">Open · Summer 2027</span></span>
    </div>
    <div class="id-counter" aria-live="polite">${counterHtml}</div>
    <nav class="id-links" aria-label="Profile">
      <a class="li" href="${ID.linkedin}" target="_blank" rel="noopener"><i aria-hidden="true">in</i><span class="id-lbl">LinkedIn</span></a>
      <a href="${ID.github}" target="_blank" rel="noopener"><i aria-hidden="true">GH</i><span class="id-lbl">GitHub</span></a>
      <a class="cv" href="${ID.resume}" target="_blank" rel="noopener"><i aria-hidden="true">CV</i><span class="id-lbl">Résumé</span></a>
      <a href="mailto:${ID.email}"><i aria-hidden="true">@</i><span class="id-lbl">Contact</span></a>
    </nav>`;
  arcadeBridge(bar.querySelector(".id-back"), '◂<span class="id-back-lbl"> ARCADE</span>');
  const counter = bar.querySelector(".id-counter");
  return (html) => { counter.innerHTML = html; };
}

export const isTyping = (e) => e.target.closest?.("input, textarea, select, [contenteditable]");

export const ignoreKey = (e) => isTyping(e) || e.metaKey || e.ctrlKey || e.altKey;

export const pageScrolls = () => document.documentElement.scrollHeight > innerHeight + 4;

export function wheelStepper(onStep, { threshold = 60, lockMs = 420 } = {}) {
  let acc = 0, lock = 0;
  return (deltaY) => {
    const now = performance.now();
    if (now < lock) return;
    acc += deltaY;
    if (Math.abs(acc) > threshold) {
      onStep(Math.sign(acc));
      acc = 0;
      lock = now + lockMs;
    }
  };
}

export function arcadeBridge(backEl, label) {
  if (window.top === window) return;
  const back = () => parent.postMessage("arcade:back", "*");
  if (backEl) {
    backEl.innerHTML = label;
    backEl.title = "Back to the arcade";
    backEl.setAttribute("aria-label", "Back to the arcade");
    backEl.addEventListener("click", (e) => { e.preventDefault(); back(); });
  }
  addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !document.querySelector('[role="dialog"]:not([hidden]), .fight.on')) back();
  });
}
