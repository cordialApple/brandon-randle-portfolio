// Rebuilds public/arcade: the loading posters, the reflection map and the galaxy.
// Run it after changing how the opening shot looks, with the dev server up:
//   npx vite --config ../vite.config.js   (from prototypes/arcade)
//   node scripts/bake.mjs                 (CHROME=path to override the browser)
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const URL_BASE = process.env.ARCADE_URL ?? "http://localhost:5300/arcade/";
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const OUT = fileURLToPath(new URL("../../../public/arcade/", import.meta.url));
const PORT = 9300 + Math.floor(Math.random() * 500);
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// one per <source> in index.html, at the widest shape it covers; narrower windows crop the sides
const POSTERS = [
  ["low", 1200, 490, true],
  ["wide", 2520, 900, false],
  ["mid", 1394, 900, false],
  ["square", 1124, 900, false],
  ["tall", 899, 900, true],
  ["phone-short", 566, 900, true],
  ["phone", 494, 900, true],
  ["slim", 449, 900, true],
];

mkdirSync(OUT, { recursive: true });
const chrome = spawn(CHROME, ["--headless=new", "--hide-scrollbars", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "bake-"))}`, "--window-size=2400,1300", "about:blank"], { stdio: "ignore" });

async function connect() {
  for (let i = 0; i < 100; i++) {
    try {
      const pages = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const socket = new WebSocket(pages.find((p) => p.type === "page").webSocketDebuggerUrl);
      await new Promise((done) => (socket.onopen = done));
      return socket;
    } catch {
      await sleep(200);
    }
  }
  throw new Error("could not reach the browser");
}

const socket = await connect();
const waiting = new Map();
let id = 0;
socket.onmessage = (e) => {
  const message = JSON.parse(e.data);
  waiting.get(message.id)?.(message);
  waiting.delete(message.id);
};
const send = (method, params = {}) =>
  new Promise((done) => {
    waiting.set(++id, done);
    socket.send(JSON.stringify({ id, method, params }));
  });
const run = async (expression) => {
  const { result } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? "page error");
  return result.result.value;
};
const webp = (png, quality) =>
  run(`(async () => {
    const bitmap = await createImageBitmap(await (await fetch(${JSON.stringify(png)})).blob());
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    return canvas.toDataURL("image/webp", ${quality});
  })()`);
const save = (name, dataUrl) => {
  const bytes = Buffer.from(dataUrl.split(",")[1], "base64");
  writeFileSync(join(OUT, name), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)} KB`);
};
async function open(width, height, touch) {
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1080 / height, mobile: touch });
  await send("Emulation.setEmulatedMedia", {
    features: [
      { name: "hover", value: touch ? "none" : "hover" },
      { name: "pointer", value: touch ? "coarse" : "fine" },
    ],
  });
  await send("Page.navigate", { url: URL_BASE });
  for (let i = 0; i < 300; i++) {
    await sleep(200);
    if (await run(`document.documentElement?.classList.contains("ready") ?? false`)) return;
  }
  throw new Error("the arcade never became ready");
}

await send("Page.enable");
// freeze on the first frame, before the lights come up: that is the frame the poster hands over to
await send("Page.addScriptToEvaluateOnNewDocument", {
  source: `const hold = setInterval(() => { if (window.__arcade) { __arcade.pause(true); clearInterval(hold); } }, 1)`,
});
try {
  await open(2160, 900, false);
  const maps = await run(`__arcade.bake()`);
  save("reflections.webp", await webp(maps.reflections, 1));
  save("galaxy.webp", await webp(maps.galaxy, 0.92));
  for (const [name, width, height, touch] of POSTERS) {
    await open(width, height, touch);
    await run(`document.querySelectorAll(".poster, .links").forEach((e) => (e.style.display = "none"))`);
    await sleep(600);
    const shot = await send("Page.captureScreenshot", { format: "png" });
    save(`poster-${name}.webp`, await webp(`data:image/png;base64,${shot.result.data}`, 0.74));
  }
} finally {
  socket.close();
  chrome.kill();
}
process.exit(0);
