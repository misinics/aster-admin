import path from "node:path";
import UniPlugin from "@dcloudio/vite-plugin-uni";
import UnoCSS from "unocss/vite";
import { defineConfig, loadEnv } from "vite";

const Uni = (
  typeof UniPlugin === "function" ? UniPlugin : (UniPlugin as { default: typeof UniPlugin }).default
) as typeof UniPlugin;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, path.resolve(process.cwd(), "env"));

  return {
    envDir: "./env",
    plugins: [UnoCSS(), Uni()],
    resolve: {
      alias: {
        "@": path.resolve(process.cwd(), "src"),
      },
    },
    server: {
      host: "0.0.0.0",
      port: Number(env.VITE_APP_PORT || 9000),
    },
    build: {
      target: "es6",
      minify: mode === "development" ? false : "esbuild",
    },
  };
});
