import type { PageResult } from "@/shared/api/types";
import { request } from "@/shared/api/request";
import type { AccountInfo, AccountPageParams, DeptInfo, RoleInfo, UserStatus } from "./types";

export function getAccountPage(params: AccountPageParams) {
  return request<PageResult<AccountInfo>>({
    url: "/system/users",
    method: "GET",
    params
  });
}

export function saveAccount(data: Partial<AccountInfo>) {
  const { id } = data;

  if (id) {
    return request<AccountInfo>({
      url: `/system/users/${id}`,
      method: "PATCH",
      data: {
        nickname: data.nickname,
        email: data.email,
        phone: data.phone,
        idCard: data.idCard,
        gender: data.gender,
        remark: data.remark,
        avatar: data.avatar,
        status: data.status,
        deptId: data.deptId,
        roleIds: data.roleIds
      }
    });
  }

  return request<AccountInfo>({
    url: "/system/users",
    method: "POST",
    data: {
      nickname: data.nickname,
      password: data.password,
      email: data.email,
      phone: data.phone,
      idCard: data.idCard,
      gender: data.gender,
      remark: data.remark,
      avatar: data.avatar,
      status: data.status,
      deptId: data.deptId,
      roleIds: data.roleIds
    }
  });
}

export function getUserDeptTree() {
  return request<DeptInfo[]>({
    url: "/system/user-depts/tree",
    method: "GET"
  });
}

export function getUserRoleOptions() {
  return request<RoleInfo[]>({
    url: "/system/user-roles/options",
    method: "GET"
  });
}

export function getAccountDetail(id: string) {
  return request<AccountInfo>({
    url: `/system/users/${id}`,
    method: "GET"
  });
}

export function toggleAccountStatus(data: { id: string; status: UserStatus }) {
  return request<AccountInfo>({
    url: `/system/users/${data.id}`,
    method: "PATCH",
    data: { status: data.status }
  });
}

export function deleteAccount(id: string) {
  return request<unknown>({
    url: `/system/users/${id}`,
    method: "DELETE"
  });
}

export function resetAccountPassword(data: { id: string; password: string }) {
  return request<AccountInfo & { revokedSessions: number }>({
    url: `/system/users/${data.id}/password`,
    method: "PATCH",
    data: { password: data.password }
  });
}

export function unlockAccount(id: string) {
  return request<AccountInfo>({
    url: `/system/users/${id}/unlock`,
    method: "PATCH"
  });
}

export function accountRoleOptions(user?: AccountInfo) {
  return (user?.userRoles ?? []).map(item => item.role).filter((role): role is RoleInfo => Boolean(role));
}
