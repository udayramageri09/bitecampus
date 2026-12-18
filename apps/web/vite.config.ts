import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Only needed in dev: the web app and API run on separate ports locally (5173/3000).
// In production (D-050) one Render service serves both from the same origin, so the
// relative fetch() paths in lib/api.ts need no proxy there at all.
const API_PROXY_PATHS = ["/health", "/ready", "/auth", "/me"];

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: Object.fromEntries(API_PROXY_PATHS.map((path) => [path, "http://localhost:3000"])),
  },
});
