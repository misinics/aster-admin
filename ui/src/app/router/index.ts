import { createRouter, createWebHashHistory, createWebHistory } from "vue-router";
import { useAuthStore } from "@/app/stores/auth";
import { useGlobalStore } from "@/app/stores/global";
import { useTabsStore } from "@/app/stores/tabs";
import { initDynamicRoutes } from "@/app/router/dynamic";
import { HOME_PATH, LOGIN_PATH, NOT_FOUND_PATH, staticRoutes } from "@/app/router/static";
import NProgress from "@/app/providers/progress";
import { globalLoadingConfig } from "@/app/config/global-loading";
import { useGlobalLoadingStore } from "@/app/stores/loading";

const APP_TITLE = import.meta.env.VITE_GLOB_APP_TITLE || "Aster Admin";
const routerMode = import.meta.env.VITE_ROUTER_MODE === "history" ? "history" : "hash";
let routeLoadingTaskId: number | undefined;

const router = createRouter({
  history:
    routerMode === "history"
      ? createWebHistory(import.meta.env.BASE_URL)
      : createWebHashHistory(import.meta.env.VITE_PUBLIC_PATH || import.meta.env.BASE_URL),
  routes: staticRoutes,
  scrollBehavior: () => ({ left: 0, top: 0 })
});

router.beforeEach(async to => {
  const authStore = useAuthStore();
  const globalStore = useGlobalStore();
  NProgress.start();
  if (globalLoadingConfig.route.enabled && routeLoadingTaskId === undefined) {
    routeLoadingTaskId = useGlobalLoadingStore().start(globalLoadingConfig.route.message);
  }
  globalStore.applyAppearance();

  if (!authStore.token) {
    if (to.path === LOGIN_PATH) {
      document.title = `登录 - ${APP_TITLE}`;
      return;
    }

    return {
      path: LOGIN_PATH,
      query: to.fullPath && to.fullPath !== "/" ? { redirect: to.fullPath } : undefined,
      replace: true
    };
  }

  if (to.path === LOGIN_PATH) {
    return {
      path: HOME_PATH,
      replace: true
    };
  }

  if (!authStore.remoteRoutesReady) {
    await initDynamicRoutes(router);
    return {
      ...to,
      replace: true
    };
  }

  if (!to.matched.length) {
    if (to.path === NOT_FOUND_PATH) return;

    return {
      path: NOT_FOUND_PATH,
      replace: true
    };
  }

  document.title = `${String(to.meta?.title ?? "后台")} - ${APP_TITLE}`;
  authStore.setRouteName(String(to.name ?? ""));
});

router.afterEach(to => {
  NProgress.done();
  finishRouteLoading();
  if (to.path === LOGIN_PATH) return;

  const tabsStore = useTabsStore();
  tabsStore.addTab(to);
});

router.onError(error => {
  NProgress.done();
  finishRouteLoading();
  console.warn("路由错误", error.message);
});

function finishRouteLoading() {
  useGlobalLoadingStore().finish(routeLoadingTaskId);
  routeLoadingTaskId = undefined;
}

export default router;
