import { request } from "./request";

export interface MiniappUser {
  id: string;
  openId: string;
  unionId?: string | null;
  nickname?: string | null;
  avatar?: string | null;
  phone?: string | null;
  status: string;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface MiniappLoginResult {
  accessToken: string;
  refreshToken: string;
  user: MiniappUser;
}

export interface MiniappRefreshResult {
  accessToken: string;
  refreshToken: string;
}

export function loginByWxCode(data: { code: string }) {
  return request<MiniappLoginResult>({
    url: "/miniapp/auth/login",
    method: "POST",
    data,
    skipAuth: true,
  });
}

export function refreshMiniappToken(refreshToken: string) {
  return request<MiniappRefreshResult>({
    url: "/miniapp/auth/refresh",
    method: "POST",
    data: { refreshToken },
    skipAuth: true,
    retry: false,
  });
}

export function getMiniappProfile() {
  return request<MiniappUser>({
    url: "/miniapp/auth/me",
  });
}

export function logoutMiniapp() {
  return request<unknown>({
    url: "/miniapp/auth/logout",
    method: "POST",
    retry: false,
  });
}
