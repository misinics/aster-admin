import { useAuthStore } from "@/store/auth";

interface ApiResponse<T> {
  code: number;
  message?: string;
  msg?: string;
  data: T;
}

type RequestMethod = "GET" | "POST" | "DELETE" | "PUT";

interface RequestOptions {
  url: string;
  method?: RequestMethod;
  data?: Record<string, unknown>;
  header?: Record<string, string>;
  skipAuth?: boolean;
  retry?: boolean;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

function normalizeUrl(url: string) {
  if (url.startsWith("http")) return url;
  return `${API_BASE_URL}${url}`;
}

export async function request<T>(options: RequestOptions): Promise<T> {
  const authStore = useAuthStore();
  const header: Record<string, string> = {
    "Content-Type": "application/json",
    ...options.header,
  };
  if (!options.skipAuth && authStore.accessToken) {
    header.Authorization = `Bearer ${authStore.accessToken}`;
  }

  const response = await uni.request({
    url: normalizeUrl(options.url),
    method: options.method || "GET",
    data: options.data,
    header,
  });

  if (response.statusCode === 401 && options.retry !== false && authStore.refreshToken) {
    const token = await authStore.refresh();
    if (token) {
      return request<T>({ ...options, retry: false });
    }
  }

  const body = response.data as ApiResponse<T> | undefined;
  if (response.statusCode < 200 || response.statusCode >= 300 || body?.code !== 0) {
    const message = body?.message || body?.msg || "请求失败";
    if (response.statusCode === 401) {
      authStore.clearSession();
    }
    throw new Error(message);
  }

  return body.data;
}
