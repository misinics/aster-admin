import type { AxiosRequestConfig } from "axios";

export interface GlobalLoadingOptions {
  message?: string;
}

export interface GlobalLoadingRequestConfig extends AxiosRequestConfig {
  globalLoading?: boolean | GlobalLoadingOptions;
}

interface ApiLoadingRule {
  method: string;
  path: string;
  message: string;
}

const DEFAULT_MESSAGE = "正在加载，请稍候...";

export const globalLoadingConfig = {
  route: {
    enabled: false,
    message: "页面加载中，请稍候..."
  },
  apiRules: [] as ApiLoadingRule[]
};

export function resolveApiLoading(config: GlobalLoadingRequestConfig): GlobalLoadingOptions | null {
  if (config.globalLoading === false) return null;
  if (config.globalLoading === true) return { message: DEFAULT_MESSAGE };
  if (typeof config.globalLoading === "object") {
    return { message: config.globalLoading.message || DEFAULT_MESSAGE };
  }

  const method = (config.method || "GET").toUpperCase();
  const path = normalizeRequestPath(config.url || "");
  const rule = globalLoadingConfig.apiRules.find(item => item.method === method && item.path === path);
  return rule ? { message: rule.message } : null;
}

function normalizeRequestPath(url: string) {
  return url.split(/[?#]/, 1)[0] || "/";
}
