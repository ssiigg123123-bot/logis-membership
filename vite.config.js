import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { tanstackRouter } from "@tanstack/router-plugin/vite";

// GitHub Pages(https://<계정>.github.io/<저장소>/)에서도 동작하도록 상대 경로로 빌드합니다.
export default defineConfig({
  base: "./",
  plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
});
