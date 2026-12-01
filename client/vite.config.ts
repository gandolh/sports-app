import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

declare const process: { readonly env: Readonly<Record<string, string | undefined>> };

const baseSegment = (process.env.SPORTS_APP_BASE ?? "").replace(/^\/+|\/+$/g, "");
const base = baseSegment === "" ? "/" : `/${baseSegment}/`;

const apiPrefix = (() => {
  const value = (process.env.SPORTS_APP_API_PREFIX ?? "").trim();
  if (value === "") return "";
  if (!/^\/[A-Za-z0-9._~/-]*[A-Za-z0-9._~-]$/.test(value)) {
    throw new Error(
      `SPORTS_APP_API_PREFIX must be empty or a path like /sports-app-api (a leading slash, no trailing one), got "${value}"`,
    );
  }
  return value;
})();

export default defineConfig({
  base,
  define: { __SPORTS_APP_API_PREFIX__: JSON.stringify(apiPrefix) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["icons/icon-192.png", "icons/icon-512.png"],
      manifest: {
        id: base,
        start_url: base,
        scope: base,
        name: "Calisthenics",
        short_name: "Calisthenics",
        description: "Zero-equipment calisthenics trainer",
        theme_color: "#e9edf1",
        background_color: "#e9edf1",
        display: "standalone",
        orientation: "portrait",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,woff2}"],
        cleanupOutdatedCaches: true,
        navigateFallback: `${base}index.html`,
      },
    }),
  ],
  server: {
    proxy: {
      "/api": { target: "http://127.0.0.1:8787", changeOrigin: false },
    },
  },
  test: {
    environment: "node",
    css: true,
    globals: true,
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
  },
});
