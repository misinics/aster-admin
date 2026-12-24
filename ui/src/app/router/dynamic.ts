import type { Router, RouteComponent, RouteRecordRaw } from "vue-router";
import { useAuthStore, type AdminMenu } from "@/app/stores/auth";

const modules = import.meta.glob([
  "/src/modules/home/index.vue",
  "/src/modules/error/NotFoundView.vue",
  "/src/modules/system/accountManage/index.vue",
  "/src/modules/system/roleManage/index.vue",
  "/src/modules/system/menuMange/index.vue",
  "/src/modules/system/deptManage/index.vue",
  "/src/modules/system/dictManage/index.vue",
  "/src/modules/system/configManage/index.vue",
  "/src/modules/system/accountSecurity/index.vue",
  "/src/modules/system/logManage/index.vue",
  "/src/modules/system/loginLogs/index.vue",
  "/src/modules/system/fileManage/index.vue",
  "/src/modules/system/onlineUsers/index.vue",
  "/src/modules/system/healthMonitor/index.vue",
  "/src/modules/system/cacheManage/index.vue",
  "/src/modules/system/jobManage/index.vue"
]);
const blankComponent = () => import("@/shared/layout/BlankRouteView.vue");

const registeredRouteNames = new Set<string>();

function normalizeComponentPath(component?: string) {
  if (!component) return "";
  const value = component.trim();
  if (!value || value === "--" || value === "-") return "";
  return value.startsWith("/") ? value : `/${value}`;
}

function resolveComponent(menu: AdminMenu): RouteComponent | undefined {
  const componentPath = normalizeComponentPath(menu.component);
  const candidateKeys = [
    componentPath ? `/src/modules${componentPath}.vue` : "",
    componentPath ? `/src/modules${componentPath}/index.vue` : ""
  ].filter(Boolean);

  for (const moduleKey of candidateKeys) {
    const component = modules[moduleKey] as RouteComponent | undefined;
    if (component) return component;
  }

  return blankComponent;
}

function toRouteRecord(menu: AdminMenu): RouteRecordRaw | undefined {
  if (!menu.path || !menu.name) return undefined;

  const meta = {
    ...menu.meta,
    title: menu.meta.title || menu.title,
    icon: menu.meta.icon || menu.icon,
    componentPath: menu.component
  };

  if (menu.redirect && menu.children?.length && !normalizeComponentPath(menu.component)) {
    return {
      path: menu.path,
      name: menu.name,
      redirect: menu.redirect,
      meta
    } as RouteRecordRaw;
  }

  const resolvedComponent = resolveComponent(menu);
  if (!resolvedComponent) return undefined;

  return {
    path: menu.path,
    name: menu.name,
    component: resolvedComponent,
    meta
  };
}

export async function initDynamicRoutes(router: Router, force = false) {
  const authStore = useAuthStore();

  await authStore.loadAuthorization(force);

  authStore.flatMenuList.forEach(menu => {
    if (registeredRouteNames.has(menu.name) || router.hasRoute(menu.name)) return;

    const route = toRouteRecord(menu);
    if (!route) return;

    router.addRoute("AdminLayout", route);
    registeredRouteNames.add(menu.name);
  });
}

export function resetDynamicRoutes(router: Router) {
  registeredRouteNames.forEach(name => {
    if (router.hasRoute(name)) {
      router.removeRoute(name);
    }
  });
  registeredRouteNames.clear();
}
