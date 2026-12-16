import { build } from "vite";
import { execSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const at = (...p) => join(root, ...p);
const dist = at("dist");
const tmp = at(".play-dist");
const site = "https://brandon-randle-portfolio.pages.dev";

if (!existsSync(join(dist, "work"))) throw new Error("run astro build first: dist/work missing");

// Cloudflare installs only the root package; the arcade keeps three/postprocessing in its own package.
if (!existsSync(at("prototypes/arcade/node_modules/three"))) {
  execSync("npm ci --omit=dev --no-audit --no-fund", { cwd: at("prototypes/arcade"), stdio: "inherit" });
}

const configFile = at("prototypes/vite.config.js");
const { PAGES } = await import(new URL("../prototypes/vite.config.js", import.meta.url));
await build({ configFile, logLevel: "warn" });

const place = (from, to) => {
  mkdirSync(dirname(to), { recursive: true });
  renameSync(from, to);
};
for (const [src, out] of Object.entries(PAGES)) place(join(tmp, src), join(dist, out));
cpSync(join(tmp, "_play"), join(dist, "_play"), { recursive: true });
rmSync(tmp, { recursive: true, force: true });

const chess = join(dist, "play/chess");
cpSync(at("prototypes/chess-layouts/shared"), join(chess, "shared"), { recursive: true });
cpSync(at("prototypes/chess-layouts/8-album-scroll.html"), join(chess, "index.html"));

const META = {
  "index.html": ["Brandon Randle — Arcade", "Brandon Randle's portfolio as an arcade: pick a game and play through his software engineering and data science work."],
  "play/racing/index.html": ["Grand Prix 68 · Brandon Randle", "An 8-bit race through Brandon Randle's experience, sector by sector."],
  "play/racing/dash/index.html": ["Grand Prix 68 Telemetry · Brandon Randle", "Telemetry dash of Brandon Randle's roles, projects and timeline."],
  "play/tactics/index.html": ["Full Stack Tactics · Brandon Randle", "An auto-battler board of Brandon Randle's projects, grouped by discipline."],
  "play/chess/index.html": ["Chess · Brandon Randle", "A chess game that introduces Brandon Randle move by move: degrees, internships, roles and what he is looking for."],
};
const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
for (const [file, [title, desc]] of Object.entries(META)) {
  const path = join(dist, file);
  const url = `${site}/${file.replace(/index\.html$/, "")}`;
  const head = [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}" />`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(desc)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${site}/og.png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
  ].join("\n");
  const html = readFileSync(path, "utf8");
  if (!/<title>[\s\S]*?<\/title>/.test(html)) throw new Error(`no <title> in ${file}`);
  writeFileSync(path, html.replace(/<title>[\s\S]*?<\/title>/, head));
}
console.log(`play pages merged into dist: ${Object.keys(META).join(", ")}`);
