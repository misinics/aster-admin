import { request } from "@/shared/api/request";
import type { MenuInfo } from "./types";

export function getMenuTree() {
  return request<MenuInfo[]>({
    url: "/system/menus/tree",
    method: "GET"
  });
}

export function saveMenu(data: Partial<MenuInfo>) {
  const { id, ...payload } = data;

  if (id) {
    return request<MenuInfo>({
      url: `/system/menus/${id}`,
      method: "PATCH",
      data: payload
    });
  }

  return request<MenuInfo>({
    url: "/system/menus",
    method: "POST",
    data: payload
  });
}

export function deleteMenu(id: string) {
  return request<unknown>({
    url: `/system/menus/${id}`,
    method: "DELETE"
  });
}

export function getMenuDetail(id: string) {
  return request<MenuInfo>({
    url: `/system/menus/${id}`,
    method: "GET"
  });
}
