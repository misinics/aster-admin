import type { AdminUserInfo } from "@/app/stores/auth";

export function getUserDisplayName(userInfo: AdminUserInfo) {
  return userInfo.nickname || userInfo.username || "未命名账号";
}

export function getAvatarFallback(userInfo: AdminUserInfo) {
  const firstChar = Array.from(getUserDisplayName(userInfo).trim())[0];
  return firstChar ? firstChar.toUpperCase() : "U";
}

export function maskPhoneNumber(phoneNumber?: string) {
  if (!phoneNumber) return "未绑定手机号";
  if (/^1[3-9]\d{9}$/.test(phoneNumber)) {
    return `${phoneNumber.slice(0, 3)}****${phoneNumber.slice(-4)}`;
  }

  return phoneNumber;
}

export function formatEmpty(value?: string | number) {
  if (value === undefined || value === null || value === "") return "-";
  return String(value);
}
