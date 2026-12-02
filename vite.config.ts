import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "web",
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      // Preserve the browser's Host header so the API's same-origin check
      // works for localhost, 127.0.0.1 and LAN access alike.
      "/api": { target: "http://localhost:3000", changeOrigin: false },
    },
  },
  build: {
    outDir: "../dist/web",
    emptyOutDir: true,
  },
});
