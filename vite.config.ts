import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
// @ts-expect-error JS plugin alongside the TS vite config
import { grokPwaPlugin } from "./scripts/grok-pwa-plugin.mjs";
// @ts-expect-error JS plugin alongside the TS vite config
import { appEnvPlugin } from "./scripts/app-env-plugin.mjs";

/**
 * Static React SPA build. Cloudflare Workers serves dist/ as static assets;
 * the Worker handles only /api/* requests. Capacitor keeps its separate
 * dist-capacitor build configuration.
 */
export default defineConfig({
  base: "/",
  server: { host: "0.0.0.0", port: 8080, strictPort: true },
  preview: { host: "127.0.0.1", port: 8081, strictPort: true },
  resolve: { tsconfigPaths: true },
  plugins: [appEnvPlugin(), grokPwaPlugin(), tailwindcss(), react()],
  build: { outDir: "dist", emptyOutDir: true, sourcemap: false },
});
