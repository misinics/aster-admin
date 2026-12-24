import type { PageResult } from "@/shared/api/types";
import { request } from "@/shared/api/request";
import type {
  AccountSecurityPolicy,
  CacheInfo,
  ConfigInfo,
  DeptInfo,
  DictInfo,
  FileInfo,
  HealthInfo,
  JobInfo,
  LogInfo,
  OnlineUserInfo
} from "./types";

export function getDeptTree() {
  return request<DeptInfo[]>({
    url: "/system/depts/tree",
    method: "GET"
  });
}

export function saveDept(data: Partial<DeptInfo>) {
  const { id, children, ...payload } = data;
  void children;

  if (id) {
    return request<DeptInfo>({
      url: `/system/depts/${id}`,
      method: "PATCH",
      data: payload
    });
  }

  return request<DeptInfo>({
    url: "/system/depts",
    method: "POST",
    data: payload
  });
}

export function deleteDept(id: string) {
  return request<unknown>({
    url: `/system/depts/${id}`,
    method: "DELETE"
  });
}

export function getDictList() {
  return request<DictInfo[]>({
    url: "/system/dicts",
    method: "GET"
  });
}

export function getConfigList() {
  return request<ConfigInfo[]>({
    url: "/system/configs",
    method: "GET"
  });
}

export function getAccountSecurityPolicy() {
  return request<AccountSecurityPolicy>({
    url: "/system/account-security",
    method: "GET"
  });
}

export function updateAccountSecurityPolicy(data: Partial<AccountSecurityPolicy>) {
  return request<AccountSecurityPolicy>({
    url: "/system/account-security",
    method: "PATCH",
    data
  });
}

export function getLogPage(params: Record<string, unknown>) {
  return request<PageResult<LogInfo>>({
    url: "/system/logs",
    method: "GET",
    params
  });
}

export function getLogDetail(id: string) {
  return request<LogInfo>({
    url: `/system/logs/${id}`,
    method: "GET"
  });
}

export function getLoginLogPage(params: Record<string, unknown>) {
  return request<PageResult<LogInfo>>({
    url: "/system/login-logs",
    method: "GET",
    params
  });
}

export function getOnlineUserPage(params: Record<string, unknown>) {
  return request<PageResult<OnlineUserInfo>>({
    url: "/system/online-users",
    method: "GET",
    params
  });
}

export function kickOnlineUser(sessionId: string) {
  return request<{ sessionId: string; userId: string; revoked: boolean }>({
    url: `/system/online-users/${sessionId}`,
    method: "DELETE"
  });
}

export function getHealthInfo() {
  return request<HealthInfo>({
    url: "/monitor/health",
    method: "GET"
  });
}

export function getCacheInfo() {
  return request<CacheInfo>({
    url: "/monitor/cache",
    method: "GET"
  });
}

export function clearCachePrefix(prefix: string) {
  return request<{ prefix: string; pattern: string; deleted: number }>({
    url: `/monitor/cache/${prefix}`,
    method: "DELETE"
  });
}

export function getJobPage(params: Record<string, unknown>) {
  return request<PageResult<JobInfo>>({
    url: "/jobs",
    method: "GET",
    params
  });
}

export function createJob(data: { name: string; payload: Record<string, unknown>; delayMs?: number }) {
  return request<JobInfo>({
    url: "/jobs",
    method: "POST",
    data
  });
}

export function getFilePage(params: Record<string, unknown>) {
  return request<PageResult<FileInfo>>({
    url: "/files",
    method: "GET",
    params
  });
}

export function uploadSystemFile(data: FormData) {
  return request<FileInfo>({
    url: "/files/upload",
    method: "POST",
    data
  });
}
