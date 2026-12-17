import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: [
        "icons/icon-192.png",
        "icons/icon-512.png",
        "icons/apple-touch-icon.png",
        "assets/exercises/*.webp",
      ],
      manifest: {
        name: "50+ 居家徒手肌力訓練",
        short_name: "50+ 肌力",
        description:
          "專為 50+ 族群設計的離線互動式居家徒手肌力教練、安全呼吸引導與運動金曲紀錄本",
        theme_color: "#3D6B59",
        background_color: "#FAF7F0",
        display: "standalone",
        orientation: "portrait",
        lang: "zh-Hant-TW",
        start_url: "/",
        icons: [
          {
            src: "/icons/icon-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "/icons/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,webp,wasm}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/music\/.*\.mp3$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "builtin-music-cache",
              expiration: {
                maxEntries: 12,
                maxAgeSeconds: 60 * 60 * 24 * 365,
              },
            },
          },
        ],
      },
    }),
  ],
});
