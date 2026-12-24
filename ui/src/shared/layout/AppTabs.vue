<template>
  <TransitionGroup
    name="fm-tab"
    tag="div"
    class="fm-tabs flex min-h-10 items-end gap-0 overflow-x-auto px-4 lg:px-6"
  >
    <RouterLink
      v-for="tab in tabsStore.visitedTabs"
      :key="tab.path"
      :to="tab.path"
      :class="
        cn(
          'group relative inline-flex h-10 shrink-0 items-center gap-2 px-3 text-sm transition-colors duration-150 focus-visible:outline-none',
          route.fullPath === tab.path
            ? 'fm-tab-active'
            : 'text-muted-foreground hover:text-foreground'
        )
      "
    >
      {{ tab.title }}
      <button
        v-if="tab.path !== WORKBENCH_PATH"
        :class="
          cn(
            'flex size-4 items-center justify-center rounded-sm transition-colors',
            route.fullPath === tab.path
              ? 'text-muted-foreground hover:bg-muted hover:text-foreground'
              : 'text-muted-foreground/60 hover:bg-muted hover:text-foreground'
          )
        "
        type="button"
        @click.prevent="closeTab(tab.path)"
      >
        <X class="size-3" />
        <span class="sr-only">关闭{{ tab.title }}</span>
      </button>
    </RouterLink>
  </TransitionGroup>
</template>

<script setup lang="ts">
import { RouterLink, useRoute, useRouter } from "vue-router";
import { X } from "lucide-vue-next";
import { useTabsStore } from "@/app/stores/tabs";
import { cn } from "@/lib/utils";

const route = useRoute();
const router = useRouter();
const tabsStore = useTabsStore();
const WORKBENCH_PATH = "/home/index";

function closeTab(path: string) {
  const tabs = tabsStore.visitedTabs;
  const index = tabs.findIndex(item => item.path === path);
  tabsStore.removeTab(path);

  if (route.fullPath === path) {
    const next = tabs[index - 1] ?? tabs[0];
    router.push(next?.path ?? WORKBENCH_PATH);
  }
}
</script>
