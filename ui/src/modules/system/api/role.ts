import type { PageResult } from "@/shared/api/types";
import { request } from "@/shared/api/request";
import type { RoleInfo, RolePageParams } from "./types";

export function getRolePage(params: RolePageParams) {
  return request<PageResult<RoleInfo>>({
    url: "/system/roles",
    method: "GET",
    params
  });
}

export function saveRole(data: Partial<RoleInfo>) {
  const { id, ...payload } = data;

  if (id) {
    return request<RoleInfo>({
      url: `/system/roles/${id}`,
      method: "PATCH",
      data: payload
    });
  }

  return request<RoleInfo>({
    url: "/system/roles",
    method: "POST",
    data: payload
  });
}

export function getRoleDetail(id: string) {
  return request<RoleInfo>({
    url: `/system/roles/${id}`,
    method: "GET"
  });
}

export function deleteRole(id: string) {
  return request<unknown>({
    url: `/system/roles/${id}`,
    method: "DELETE"
  });
}

export function getRoleSelectList(name = "") {
  return request<PageResult<RoleInfo>>({
    url: "/system/roles",
    method: "GET",
    params: { page: 1, pageSize: 100, name }
  });
}

export function getRoleMenus(id: string) {
  return request<string[]>({
    url: `/system/roles/${id}/menus`,
    method: "GET"
  });
}

export function authorizeRoleMenus(data: { roleId: string; menuIds: string[] }) {
  return request<unknown>({
    url: `/system/roles/${data.roleId}/menus`,
    method: "PUT",
    data: { menuIds: data.menuIds }
  });
}
