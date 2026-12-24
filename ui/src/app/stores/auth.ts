import { computed, ref } from "vue";
import { defineStore } from "pinia";
import {
  getAuthRoutes,
  getCurrentUser,
  login,
  type AuthUserInfo,
  type BackendMenuNode,
  type LoginParams
} from "@/app/api/authorization";

export interface AdminRouteMeta {
  title: string;
  icon?: string;
  activeMenu?: string;
  isLink?: string;
  isHide?: boolean;
  isFull?: boolean;
  isAffix?: boolean;
  isKeepAlive?: boolean;
  componentPath?: string;
  permission?: string;
}

export interface AdminMenu {
  id: string;
  path: string;
  name: string;
  title: string;
  icon?: string;
  component?: string;
  redirect?: string;
  permission?: string;
  meta: AdminRouteMeta;
  children?: AdminMenu[];
}

export interface AdminUserInfo extends AuthUserInfo {
  permissionList: string[];
}

const DEFAULT_USER_INFO: AdminUserInfo = {
  id: "",
  username: "",
  nickname: "",
  phone: "",
  avatar: "",
  roles: [],
  permissions: [],
  permissionList: []
};

function readStorage(key: string) {
  return window.localStorage.getItem(key) || "";
}

function readStorageJson<T>(key: string, fallback: T) {
  const value = readStorage(key);
  if (!value) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function normalizePath(path?: string | null) {
  const value = path?.trim() ?? "";
  if (!value) return "/";
  return value.startsWith("/") ? value : `/${value}`;
}

function normalizeComponentPath(component?: string | null) {
  const value = component?.trim() ?? "";
  if (!value) return undefined;
  return value.startsWith("/") ? value : `/${value}`;
}

function flattenMenus(menus: AdminMenu[]): AdminMenu[] {
  return menus.flatMap(menu => [menu, ...(menu.children ? flattenMenus(menu.children) : [])]);
}

function filterVisibleMenus(menus: AdminMenu[]): AdminMenu[] {
  return menus
    .filter(menu => !menu.meta.isHide)
    .map(menu => ({
      ...menu,
      children: menu.children ? filterVisibleMenus(menu.children) : undefined
    }));
}

function buildBreadcrumbMap(menus: AdminMenu[], parent: AdminMenu[] = [], result: Record<string, AdminMenu[]> = {}) {
  for (const menu of menus) {
    result[menu.path] = [...parent, menu];
    if (menu.children?.length) {
      buildBreadcrumbMap(menu.children, result[menu.path], result);
    }
  }

  return result;
}

function permissionScope(permission: string) {
  return permission.split(":").slice(0, 2).join(":");
}

function actionFromPermission(permission: string) {
  const [, , action] = permission.split(":");
  if (action === "update") return "edit";
  if (action === "updatePermission") return "authorizeMenu";
  if (action === "updateRole") return "edit";
  return action || permission;
}

function transformMenuNode(node: BackendMenuNode): AdminMenu {
  const children = (node.children ?? []).filter(child => child.type !== "BUTTON").map(child => transformMenuNode(child));
  const path = normalizePath(node.path);
  const title = node.title || node.name || path;
  const icon = node.icon || "Menu";
  const component = normalizeComponentPath(node.component);

  return {
    id: node.id,
    path,
    name: node.name || path.replace(/[^a-zA-Z0-9]/g, "_"),
    title,
    icon,
    component,
    permission: node.permission || undefined,
    redirect: children.length ? children[0]?.path : undefined,
    meta: {
      title,
      icon,
      isHide: Boolean(node.hidden),
      isFull: false,
      isAffix: path === "/home/index",
      isKeepAlive: false,
      componentPath: component,
      permission: node.permission || undefined
    },
    children: children.length ? children : undefined
  };
}

export const useAuthStore = defineStore("admin-auth", () => {
  const accessToken = ref(readStorage("accessToken") || readStorage("token"));
  const refreshToken = ref(readStorage("refreshToken"));
  const userInfo = ref<AdminUserInfo>({
    id: readStorage("userId"),
    username: readStorage("username") || DEFAULT_USER_INFO.username,
    nickname: readStorage("nickname"),
    phone: readStorage("phone"),
    avatar: readStorage("avatar"),
    roles: readStorageJson<string[]>("roles", []),
    permissions: readStorageJson<string[]>("permissions", []),
    permissionList: readStorageJson<string[]>("permissions", []),
  });
  const authMenuList = ref<AdminMenu[]>([]);
  const routeName = ref("");
  const authButtonList = ref<Record<string, string[]>>({});
  const remoteRoutesReady = ref(false);
  const loadingAuthorization = ref(false);

  const token = computed(() => accessToken.value);
  const showMenuList = computed(() => filterVisibleMenus(authMenuList.value));
  const flatMenuList = computed(() => flattenMenus(authMenuList.value));
  const breadcrumbMap = computed(() => buildBreadcrumbMap(showMenuList.value));
  const firstMenuPath = computed(() => {
    const firstLeaf = flatMenuList.value.find(menu => !menu.children?.length && !menu.meta.isHide);
    return firstLeaf?.path ?? "/home/index";
  });

  function persistCredential(key: string, value: string) {
    if (value) {
      window.localStorage.setItem(key, value);
      return;
    }
    window.localStorage.removeItem(key);
  }

  function setAccessToken(value: string) {
    accessToken.value = value;
    persistCredential("accessToken", value);
    persistCredential("token", value);
  }

  function setRefreshToken(value: string) {
    refreshToken.value = value;
    persistCredential("refreshToken", value);
  }

  function setUserInfo(value?: AuthUserInfo) {
    const permissions = value?.permissions ?? [];
    userInfo.value = {
      id: value?.id ?? "",
      username: value?.username || DEFAULT_USER_INFO.username,
      nickname: value?.nickname || "",
      email: value?.email || "",
      phone: value?.phone || "",
      avatar: value?.avatar || "",
      status: value?.status,
      roles: value?.roles ?? [],
      permissions,
      permissionList: permissions
    };
    persistCredential("userId", userInfo.value.id);
    persistCredential("username", userInfo.value.username);
    persistCredential("nickname", userInfo.value.nickname || "");
    persistCredential("phone", userInfo.value.phone || "");
    persistCredential("avatar", userInfo.value.avatar || "");
    persistCredential("roles", JSON.stringify(userInfo.value.roles ?? []));
    persistCredential("permissions", JSON.stringify(permissions));
  }

  function buildButtonPermissions(permissions: string[], menus: AdminMenu[]) {
    const permissionSet = new Set(permissions);
    return flattenMenus(menus).reduce<Record<string, string[]>>((result, menu) => {
      if (!menu.permission) return result;
      const scope = permissionScope(menu.permission);
      const actions = [...permissionSet]
        .filter(permission => permissionScope(permission) === scope)
        .map(permission => actionFromPermission(permission))
        .filter(action => action !== "list");
      if (actions.length) {
        result[menu.name] = actions;
      }
      return result;
    }, {});
  }

  function hasMenuAccess(menu: BackendMenuNode, permissions: Set<string>, isSuperAdmin: boolean): boolean {
    if (isSuperAdmin || !menu.permission) return true;
    if (permissions.has(menu.permission)) return true;
    return (menu.children ?? []).some(child => hasMenuAccess(child, permissions, isSuperAdmin));
  }

  function filterAccessibleMenus(menus: BackendMenuNode[], user: AuthUserInfo): BackendMenuNode[] {
    const permissions = new Set(user.permissions ?? []);
    const isSuperAdmin = Boolean(user.roles?.includes("super_admin"));
    return menus
      .filter(menu => hasMenuAccess(menu, permissions, isSuperAdmin))
      .map(menu => ({
        ...menu,
        children: filterAccessibleMenus(menu.children ?? [], user)
      }));
  }

  function attachAccessibleDirectories(menus: AdminMenu[]): AdminMenu[] {
    return menus
      .map(menu => ({
        ...menu,
        children: menu.children ? attachAccessibleDirectories(menu.children) : undefined
      }))
      .filter(menu => menu.children?.length || menu.component || menu.permission);
  }

  function transformAuthorizedMenus(routes: BackendMenuNode[], user: AuthUserInfo): AdminMenu[] {
    const accessibleRoutes = filterAccessibleMenus(routes, user);
    const transformed = accessibleRoutes.map(node => transformMenuNode(node));
    return attachAccessibleDirectories(transformed);
  }

  function currentPermissions(user: AuthUserInfo): string[] {
    return user.permissions ?? [];
  }

  async function loginWithPassword(params: LoginParams) {
    const data = await login(params);
    if (!data.accessToken) {
      throw new Error("登录成功但未返回 accessToken");
    }

    setAccessToken(data.accessToken);
    setRefreshToken(data.refreshToken);
    setUserInfo(data.user);
    remoteRoutesReady.value = false;

    return data;
  }

  async function loadAuthorization(force = false) {
    if (remoteRoutesReady.value && !force) return;

    if (!accessToken.value) {
      authMenuList.value = [];
      authButtonList.value = {};
      remoteRoutesReady.value = true;
      return;
    }

    loadingAuthorization.value = true;
    try {
      const [currentUser, routes] = await Promise.all([getCurrentUser(), getAuthRoutes()]);
      setUserInfo(currentUser);
      authMenuList.value = transformAuthorizedMenus(routes ?? [], currentUser);
      authButtonList.value = buildButtonPermissions(currentPermissions(currentUser), authMenuList.value);
      remoteRoutesReady.value = true;
    } finally {
      loadingAuthorization.value = false;
    }
  }

  function setRouteName(name: string) {
    routeName.value = name;
  }

  function clearSession() {
    setAccessToken("");
    setRefreshToken("");
    authMenuList.value = [];
    authButtonList.value = {};
    remoteRoutesReady.value = false;
    setUserInfo();
  }

  function hasButton(code: string, targetRouteName = routeName.value) {
    if (code === "view") return true;
    if (userInfo.value.roles?.includes("super_admin")) return true;
    const routeButtons = targetRouteName ? authButtonList.value[targetRouteName] : undefined;
    return routeButtons ? routeButtons.includes(code) : true;
  }

  function getBreadcrumb(path: string) {
    return breadcrumbMap.value[path] ?? [];
  }

  return {
    accessToken,
    refreshToken,
    token,
    userInfo,
    authMenuList,
    showMenuList,
    flatMenuList,
    breadcrumbMap,
    firstMenuPath,
    routeName,
    authButtonList,
    remoteRoutesReady,
    loadingAuthorization,
    setAccessToken,
    setRefreshToken,
    setUserInfo,
    clearSession,
    loginWithPassword,
    loadAuthorization,
    setRouteName,
    hasButton,
    getBreadcrumb
  };
});
