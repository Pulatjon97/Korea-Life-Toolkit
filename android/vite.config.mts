import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const at = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/**
 * Bundles the website's own screens and rules for the Android app. Only the modules that need a
 * server are swapped for ones that work on the device.
 */
export default defineConfig({
  root: at("./app"),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "next/link", replacement: at("./app/on-device/link.tsx") },
      { find: "next/navigation", replacement: at("./app/on-device/router.tsx") },
      { find: "@/i18n/server", replacement: at("./app/on-device/i18n.ts") },
      { find: "@/lib/dev-network", replacement: at("./app/on-device/origins.ts") },
      { find: "@/server/auth", replacement: at("./app/on-device/user.ts") },
      { find: "@/server/session", replacement: at("./app/on-device/user.ts") },
      { find: "@/server/db", replacement: at("./app/on-device/db.ts") },
      { find: /^@\//, replacement: `${at("../src")}/` },
    ],
  },
  define: { "process.env.BETTER_AUTH_URL": "undefined" },
  build: { outDir: at("./build/web"), emptyOutDir: true, target: "chrome111" },
});
