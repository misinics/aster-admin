import axios, { type AxiosError, type InternalAxiosRequestConfig } from "axios";
import { toast } from "vue-sonner";
import { useAuthStore } from "@/app/stores/auth";
import { resolveApiLoading, type GlobalLoadingRequestConfig } from "@/app/config/global-loading";
import { useGlobalLoadingStore } from "@/app/stores/loading";
import type { ApiResult } from "./types";

const DEFAULT_BASE_URL = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "";
const LOGIN_PATH = "/login";
const UNAUTHORIZED_CODE = 401;

interface RefreshResult {
  accessToken: string;
  refreshToken: string;
}

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
  _globalLoadingTaskId?: number;
  globalLoading?: GlobalLoadingRequestConfig["globalLoading"];
}

let refreshPromise: Promise<void> | null = null;
let isRedirectingToJumpUrl = false;

function createService(baseURL = DEFAULT_BASE_URL, refreshUnauthorized = true) {
  const service = axios.create({
    baseURL,
    timeout: 15000,
    withCredentials: true
  });

  service.interceptors.request.use(config => {
    const authStore = useAuthStore();
    const requestConfig = config as RetryableRequestConfig;
    config.baseURL ||= baseURL;

    if (authStore.accessToken && config.headers) {
      config.headers.set("Authorization", `Bearer ${authStore.accessToken}`);
    }

    const loadingOptions = resolveApiLoading(requestConfig);
    if (loadingOptions) {
      requestConfig._globalLoadingTaskId = useGlobalLoadingStore().start(loadingOptions.message || "正在加载，请稍候...");
    }

    return config;
  });

  service.interceptors.response.use(
    response => {
      finishRequestLoading(response.config as RetryableRequestConfig);
      const payload = response.data as ApiResult<unknown>;

      if (payload && isUnauthorizedCode(payload.code)) {
        if (!redirectToJumpUrl()) {
          toast.error(payload.message || payload.msg || "暂未登录");
        }
        return Promise.reject(payload);
      }

      if (payload && typeof payload.code === "number" && payload.code !== 0) {
        toast.error(payload.message || payload.msg || "请求失败");
        return Promise.reject(payload);
      }

      return payload?.data ?? response.data;
    },
    async (error: AxiosError) => {
      finishRequestLoading(error.config as RetryableRequestConfig | undefined);
      const responsePayload = resolveErrorPayload(error);
      if (isUnauthorizedCode(error.response?.status)) {
        const config = error.config as RetryableRequestConfig | undefined;
        const authStore = useAuthStore();

        if (refreshUnauthorized && config && !config._retry && authStore.refreshToken) {
          config._retry = true;
          try {
            await refreshAccessToken(baseURL, authStore.refreshToken);
            return service.request(config);
          } catch {
            // The refresh request is authoritative. Redirect only after it fails.
          }
        }

        if (!redirectToJumpUrl()) {
          toast.error("登录失效，请重新登录");
        }
        return Promise.reject(responsePayload ?? error);
      }

      const message = error.message.includes("timeout")
        ? "请求超时，请稍后重试"
        : error.message.includes("Network Error")
          ? "网络异常，请检查连接"
          : responsePayload?.message || "请求失败";

      toast.error(message);
      return Promise.reject(responsePayload ?? new Error(message));
    }
  );

  return service;
}

function resolveErrorPayload(error: AxiosError) {
  const payload = error.response?.data;
  if (!payload || typeof payload !== "object") return undefined;

  const result = payload as Partial<ApiResult<unknown>>;
  return typeof result.code === "number" && typeof result.message === "string" ? result : undefined;
}

function finishRequestLoading(config?: RetryableRequestConfig) {
  if (!config?._globalLoadingTaskId) return;
  useGlobalLoadingStore().finish(config._globalLoadingTaskId);
  config._globalLoadingTaskId = undefined;
}

const service = createService(DEFAULT_BASE_URL);

async function refreshAccessToken(baseURL: string, refreshToken: string) {
  if (!refreshPromise) {
    refreshPromise = axios
      .post<ApiResult<RefreshResult>>(
        `${baseURL}/auth/refresh`,
        { refreshToken },
        {
          timeout: 15000,
          withCredentials: true
        }
      )
      .then(response => {
        const result = response.data;
        if (result.code !== 0 || !result.data?.accessToken || !result.data.refreshToken) {
          throw new Error(result.message || result.msg || "刷新登录状态失败");
        }

        const authStore = useAuthStore();
        authStore.setAccessToken(result.data.accessToken);
        authStore.setRefreshToken(result.data.refreshToken);
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

function isUnauthorizedCode(code: unknown) {
  return code === UNAUTHORIZED_CODE;
}

function redirectToJumpUrl() {
  if (isRedirectingToJumpUrl) return true;

  const authStore = useAuthStore();
  authStore.clearSession();

  isRedirectingToJumpUrl = true;
  const current = `${window.location.hash || window.location.pathname}${window.location.search}`;
  const redirect = current && !current.includes(LOGIN_PATH) ? current.replace(/^#/, "") : "";
  const query = redirect ? `?redirect=${encodeURIComponent(redirect)}` : "";
  window.location.hash = `${LOGIN_PATH}${query}`;
  window.setTimeout(() => {
    isRedirectingToJumpUrl = false;
  }, 800);
  return true;
}

export function request<T>(config: GlobalLoadingRequestConfig) {
  return service.request<unknown, T>(config);
}

export function createRequest(baseURL: string) {
  const service = createService(baseURL, false);

  return function moduleRequest<T>(config: GlobalLoadingRequestConfig) {
    return service.request<unknown, T>(config);
  };
}
