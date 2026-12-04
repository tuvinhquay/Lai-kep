import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  base: "./",
  resolve: { tsconfigPaths: true },
  plugins: [tailwindcss(), react()],
  build: {
    outDir: "dist-capacitor",
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      input: { index: "index.capacitor.html" },
    },
  },
});
