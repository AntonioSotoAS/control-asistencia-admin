import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  // Destino del proxy /api: BACKEND_TARGET, o el mismo servidor de VITE_API_URL.
  let apiOrigin = "";
  try {
    apiOrigin = env.VITE_API_URL ? new URL(env.VITE_API_URL.trim()).origin : "";
  } catch {
    apiOrigin = "";
  }
  const proxyTarget = env.BACKEND_TARGET || apiOrigin || "http://localhost:9000";

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        "@": fileURLToPath(
          new URL("./src", import.meta.url)
        ),
      },
    },
    server: {
      proxy: {
        "/api": {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});