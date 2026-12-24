import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = process.cwd();
const envDir = resolve(root, "env");

function readEnvFile(file) {
  const path = resolve(envDir, file);
  try {
    return readFileSync(path, "utf8")
      .split(/\r?\n/)
      .reduce((result, line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) return result;
        const index = trimmed.indexOf("=");
        if (index < 0) return result;
        const key = trimmed.slice(0, index).trim();
        const rawValue = trimmed.slice(index + 1).trim();
        result[key] = rawValue.replace(/^['"]|['"]$/g, "");
        return result;
      }, {});
  } catch {
    return {};
  }
}

const mode = process.env.NODE_ENV || "development";
const env = {
  ...readEnvFile(".env"),
  ...readEnvFile(`.env.${mode}`),
};

const srcDir = resolve(root, "src");
mkdirSync(srcDir, { recursive: true });

const appTitle = env.VITE_APP_TITLE || "Aster Admin";

writeFileSync(
  resolve(srcDir, "pages.json"),
  `${JSON.stringify(
    {
      pages: [
        {
          path: "pages/index/index",
          style: { navigationBarTitleText: "首页" },
        },
        {
          path: "pages/me/me",
          style: { navigationBarTitleText: "我的" },
        },
      ],
      globalStyle: {
        navigationBarTextStyle: "black",
        navigationBarTitleText: appTitle,
        navigationBarBackgroundColor: "#ffffff",
        backgroundColor: "#f5f7fb",
      },
      tabBar: {
        color: "#667085",
        selectedColor: "#0f172a",
        backgroundColor: "#ffffff",
        borderStyle: "black",
        list: [
          { pagePath: "pages/index/index", text: "首页" },
          { pagePath: "pages/me/me", text: "我的" },
        ],
      },
    },
    null,
    2,
  )}\n`,
);

writeFileSync(
  resolve(srcDir, "manifest.json"),
  `${JSON.stringify(
    {
      name: appTitle,
      appid: "__UNI__ASTER_ADMIN_MINI",
      description: "Aster Admin 微信小程序端",
      versionName: "0.1.0",
      versionCode: "100",
      transformPx: false,
      "mp-weixin": {
        appid: env.VITE_WX_APPID || "",
        setting: {
          urlCheck: false,
          es6: true,
          minified: true,
        },
        optimization: {
          subPackages: true,
        },
      },
      uniStatistics: {
        enable: false,
      },
      vueVersion: "3",
    },
    null,
    2,
  )}\n`,
);
