import { PAL } from "./palette";
import { drawText, textWidth, widest } from "./font";

export const LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/brandon-randle-link/", aria: "Brandon Randle on LinkedIn" },
  { label: "GitHub", href: "https://github.com/cordialApple", aria: "Brandon Randle on GitHub" },
  { label: "Résumé", href: "/resume/brandon-randle-resume.pdf", aria: "Brandon Randle résumé (PDF)" },
];

export type StripMode = "side" | "top" | "overlay";

function linesCanvas(lines: string[], fg: string, bg: string, s: number, padX = 4, padY = 3): HTMLCanvasElement {
  const w = widest(lines, padX);
  const h = lines.length * 10 - 2 + padY * 2;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  c.className = "px";
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  lines.forEach((l, i) => drawText(ctx, l, padX, padY + i * 10, fg));
  c.style.width = `${w * s}px`;
  c.style.height = `${h * s}px`;
  return c;
}

export interface Identity {
  layout(mode: StripMode, box: { left: number; top: number; right: number; bottom: number }): void;
  setInWorld(v: boolean): void;
}

export function buildIdentity(onSkip: () => void): Identity {
  let inWorld = true;
  const applyWorldState = () => {
    skip.style.display = inWorld ? "" : "none";
    strip.classList.toggle("compact", !inWorld && strip.dataset.mode === "overlay");
  };
  const strip = document.createElement("nav");
  strip.id = "identity";
  strip.setAttribute("aria-label", "Brandon Randle");
  const skip = document.createElement("button");
  skip.id = "skip";
  skip.type = "button";
  skip.setAttribute("aria-label", "Skip to games");
  skip.addEventListener("click", (e) => {
    e.stopPropagation();
    onSkip();
  });
  document.body.append(strip, skip);

  return {
    layout(mode, box) {
      const side = mode === "side";
      const name = side ? ["BRANDON", "RANDLE"] : ["BRANDON RANDLE"];
      const tag = side ? ["Data eng", "+ backend"] : ["Data eng + backend  -  LSU"];
      const skipText = side ? ["Skip to", "games >"] : ["Skip to games >"];
      let avail = (box.right - box.left) / 2;
      if (side) avail = box.left - 20;
      else if (mode === "top") avail = innerWidth - 32;
      const linkRowW = side ? widest(LINKS.map((l) => l.label), 4) : LINKS.reduce((a, l) => a + textWidth(l.label) + 14, 0);
      const s = Math.max(1, Math.min(3, Math.floor(avail / Math.max(widest(tag), linkRowW))));
      const ns = Math.max(s, Math.min(s + 1, Math.floor(avail / widest(name))));

      const nameC = linesCanvas(name, PAL.white, "transparent", ns, 0, 0);
      const tagC = linesCanvas(tag, PAL.lav, "transparent", s, 0, 0);
      const links = document.createElement("div");
      links.className = "links";
      for (const l of LINKS) {
        const a = document.createElement("a");
        a.href = l.href;
        a.target = "_blank";
        a.rel = "noopener";
        a.setAttribute("aria-label", l.aria);
        a.appendChild(linesCanvas([l.label], PAL.white, PAL.violet2, s));
        links.appendChild(a);
      }
      strip.replaceChildren(nameC, tagC, links);
      strip.dataset.mode = mode;
      applyWorldState();
      skip.replaceChildren(linesCanvas(skipText, PAL.sh3, PAL.cyan, s));

      Object.assign(strip.style, { left: "", top: "", bottom: "", right: "", width: "" });
      Object.assign(skip.style, { left: "", top: "", bottom: "", right: "", transform: "" });
      if (side) {
        Object.assign(strip.style, { left: "0px", width: `${box.left}px`, bottom: "24px" });
        Object.assign(skip.style, { left: `${box.right + (innerWidth - box.right) / 2}px`, top: "50%", transform: "translate(-50%, -50%)" });
      } else if (mode === "top") {
        Object.assign(strip.style, { left: "0px", width: "100%", top: `${Math.max(8, box.top / 2 - 48)}px` });
        Object.assign(skip.style, { left: "50%", top: `${box.bottom + 14}px`, transform: "translateX(-50%)" });
      } else {
        Object.assign(strip.style, { left: `${box.left + 8}px`, top: `${box.top + 8}px` });
        Object.assign(skip.style, { right: `${innerWidth - box.right + 8}px`, top: `${box.top + 8}px` });
      }
    },
    setInWorld(v) {
      inWorld = v;
      applyWorldState();
    },
  };
}
