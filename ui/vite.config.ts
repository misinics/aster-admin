import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import vue from "@vitejs/plugin-vue";
import { defineConfig, loadEnv, type ProxyOptions } from "vite";

type ProxyItem = [string, string];

function parseProxyList(value?: string): ProxyItem[] {
  if (!value) return [];

  try {
    const proxyList = JSON.parse(value) as unknown;
    if (!Array.isArray(proxyList)) return [];

    return proxyList.filter(
      (item): item is ProxyItem =>
        Array.isArray(item) && typeof item[0] === "string" && typeof item[1] === "string"
    );
  } catch {
    return [];
  }
}

function createProxy(list: ProxyItem[] = []) {
  return list.reduce<Record<string, ProxyOptions>>((result, [prefix, target]) => {
    result[prefix] = {
      target,
      changeOrigin: true,
      ws: true,
      ...(target.startsWith("https://") ? { secure: false } : {})
    };

    return result;
  }, {});
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    base: env.VITE_PUBLIC_PATH || "/",
    plugins: [vue(), tailwindcss()],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src")
      }
    },
    server: {
      host: "0.0.0.0",
      port: Number(env.VITE_PORT || 5173),
      open: env.VITE_OPEN === "true",
      cors: true,
      proxy: createProxy(parseProxyList(env.VITE_PROXY))
    }
  };
});
