import type { RouteRecordRaw } from "vue-router";
import AdminLayout from "@/shared/layout/AdminLayout.vue";
import HomeIndex from "@/modules/home/index.vue";
import NotFoundView from "@/modules/error/NotFoundView.vue";

export const HOME_PATH = "/home/index";
export const LOGIN_PATH = "/login";
export const NOT_FOUND_PATH = "/404";

export const staticRoutes: RouteRecordRaw[] = [
  {
    path: LOGIN_PATH,
    name: "login",
    component: () => import("@/modules/login/index.vue"),
    meta: {
      title: "登录",
      hideTab: true
    }
  },
  {
    path: "/",
    name: "AdminLayout",
    component: AdminLayout,
    redirect: HOME_PATH,
    children: [
      {
        path: HOME_PATH,
        name: "homeIndex",
        component: HomeIndex,
        meta: {
          title: "工作台",
          isAffix: true
        }
      },
    ]
  },
  {
    path: NOT_FOUND_PATH,
    name: "notFound",
    component: NotFoundView,
    meta: {
      title: "404",
      hideTab: true
    }
  }
];
