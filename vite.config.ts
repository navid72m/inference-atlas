import { defineConfig } from "vite";
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/inference-atlas/" : "/",
  build: { sourcemap: false },
}));
