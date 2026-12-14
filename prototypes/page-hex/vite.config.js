import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
import { readdirSync } from "node:fs";

const at = path => fileURLToPath(new URL(path, import.meta.url));
const root = at(".");

export default defineConfig({
  root,
  publicDir: at("../../public"),
  server: { port: 5183, strictPort: true, fs: { allow: [at("../..")] } },
  build: {
    outDir: "dist",
    rollupOptions: { input: Object.fromEntries(readdirSync(root).filter(f => f.endsWith(".html")).map(f => [f.replace(".html", ""), root + f])) },
  },
});
