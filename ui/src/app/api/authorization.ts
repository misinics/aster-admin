import { request } from "@/shared/api/request";

export interface LoginParams {
  phone: string;
  password: string;
  captchaId: string;
  captchaCode: string;
}

export interface AuthUserInfo {
  id: string;
  username: string;
  sessionId?: string;
  nickname?: string;
  email?: string;
  phone?: string;
  avatar?: string;
  status?: "ACTIVE" | "DISABLED";
  roles?: string[];
  permissions?: string[];
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  user: AuthUserInfo;
}

export interface CaptchaResult {
  captchaId: string;
  image: string;
  expiresIn: number;
}

export type MenuType = "DIRECTORY" | "MENU" | "BUTTON" | "LINK";

export interface BackendMenuNode {
  id: string;
  parentId?: string | null;
  type: MenuType;
  title: string;
  name?: string | null;
  path?: string | null;
  component?: string | null;
  permission?: string | null;
  icon?: string | null;
  sort?: number;
  hidden?: boolean;
  external?: boolean;
  children?: BackendMenuNode[];
}

export function login(data: LoginParams) {
  return request<LoginResult>({
    url: "/auth/login",
    method: "POST",
    data
  });
}

export function getCaptcha() {
  return request<CaptchaResult>({
    url: "/auth/captcha",
    method: "GET",
    params: { t: Date.now() }
  });
}

export function refreshToken(refreshToken: string) {
  return request<Pick<LoginResult, "accessToken" | "refreshToken">>({
    url: "/auth/refresh",
    method: "POST",
    data: { refreshToken }
  });
}

export function logout() {
  return request({
    url: "/auth/logout",
    method: "POST"
  });
}

export function logoutAll() {
  return request({
    url: "/auth/logout-all",
    method: "POST"
  });
}

export function getCurrentUser() {
  return request<AuthUserInfo>({
    url: "/auth/me",
    method: "GET"
  });
}

export function updateProfile(data: Pick<AuthUserInfo, "nickname" | "phone" | "avatar">) {
  return request<AuthUserInfo>({
    url: "/auth/profile",
    method: "PATCH",
    data
  });
}

export function changePassword(data: { oldPassword: string; newPassword: string }) {
  return request<{ userId: string; revokedOtherSessions: number }>({
    url: "/auth/password",
    method: "PATCH",
    data
  });
}

export function getAuthRoutes() {
  return request<BackendMenuNode[]>({
    url: "/auth/routes",
    method: "GET"
  });
}

export function requestPasswordReset(email: string) {
  return request<{ message?: string }>({
    url: "/auth/password-reset/request",
    method: "POST",
    data: { email }
  });
}

export function confirmPasswordReset(data: { email: string; code: string; newPassword: string }) {
  return request<{ message?: string }>({
    url: "/auth/password-reset/confirm",
    method: "POST",
    data
  });
}
