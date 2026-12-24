import type { RouteLocationNormalizedLoaded } from "vue-router";
import { defineStore } from "pinia";
import { computed, ref } from "vue";

export interface VisitedTab {
  path: string;
  title: string;
  name?: string;
}

const WORKBENCH_PATH = "/home/index";

export const useTabsStore = defineStore("admin-tabs", () => {
  const visitedTabs = ref<VisitedTab[]>([
    {
      path: WORKBENCH_PATH,
      title: "工作台",
      name: "homeIndex"
    }
  ]);

  const aliveNames = computed(() => visitedTabs.value.map(item => item.name).filter(Boolean));

  function addTab(route: RouteLocationNormalizedLoaded) {
    if (!route.name || route.meta?.hideTab) return;
    if (visitedTabs.value.some(item => item.path === route.fullPath)) return;

    visitedTabs.value.push({
      path: route.fullPath,
      title: String(route.meta?.title ?? route.name),
      name: String(route.name)
    });
  }

  function removeTab(path: string) {
    if (path === WORKBENCH_PATH) return;
    visitedTabs.value = visitedTabs.value.filter(item => item.path !== path);
  }

  return {
    visitedTabs,
    aliveNames,
    addTab,
    removeTab
  };
});
