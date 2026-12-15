import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));

export const PAGES = {
  "arcade/index.html": "index.html",
  "page-racing/1-attract.html": "play/racing/index.html",
  "page-racing/3-telemetry.html": "play/racing/dash/index.html",
  "page-hex/c-traits.html": "play/tactics/index.html",
};

export default defineConfig({
  root: here("."),
  publicDir: here("../public"),
  server: { port: Number(process.env.PORT) || 5300, strictPort: true },
  build: {
    outDir: here("../.play-dist"),
    emptyOutDir: true,
    copyPublicDir: false,
    assetsDir: "_play",
    chunkSizeWarningLimit: 1500,
    rolldownOptions: { input: Object.keys(PAGES).map(here) },
  },
});
