import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 개발할 때는 5173번에서 화면을 보고, /api와 /ws 요청은 스프링부트로 넘겨요
const backend = process.env.LOUNGE_BACKEND ?? "http://localhost:8080";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": backend,
      "/ws": { target: backend, ws: true },
    },
  },
});
