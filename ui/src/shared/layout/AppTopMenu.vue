<template>
  <nav class="fm-top-menu hidden h-12 shrink-0 items-center gap-3 border-b bg-background px-4 lg:flex lg:px-6">
    <RouterLink to="/home/index" class="flex shrink-0 items-center gap-2 font-semibold">
      <img
        v-if="globalStore.clientFullLogoUrl"
        :src="globalStore.clientFullLogoUrl"
        :alt="appTitle"
        class="h-7 max-w-40 object-contain"
      >
      <template v-else>
        <span class="fm-brand-mark grid size-8 place-items-center rounded-md">
          <img
            v-if="globalStore.clientThumbnailLogoUrl"
            :src="globalStore.clientThumbnailLogoUrl"
            :alt="appTitle"
            class="size-full rounded-md object-cover"
          >
          <Command v-else class="size-4" />
        </span>
        <span class="max-w-40 truncate">{{ appTitle }}</span>
      </template>
    </RouterLink>

    <Separator orientation="vertical" class="h-5" />

    <div class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto py-1">
      <template v-for="menu in authStore.showMenuList" :key="menu.path">
        <DropdownMenu v-if="menu.children?.length">
          <DropdownMenuTrigger as-child>
            <button
              type="button"
              :class="rootMenuClass(menu)"
            >
              <component :is="resolveMenuIcon(menu)" class="size-4 shrink-0" />
              <span class="truncate">{{ menu.title }}</span>
              <ChevronDown class="size-3.5 shrink-0 opacity-55" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" class="w-52">
            <AppTopMenuItem v-for="child in menu.children" :key="child.path" :menu="child" />
          </DropdownMenuContent>
        </DropdownMenu>

        <RouterLink v-else :to="menu.path" :class="rootMenuClass(menu)">
          <component :is="resolveMenuIcon(menu)" class="size-4 shrink-0" />
          <span class="truncate">{{ menu.title }}</span>
        </RouterLink>
      </template>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { ChevronDown, Circle, Command } from "lucide-vue-next";
import { useAuthStore, type AdminMenu } from "@/app/stores/auth";
import { useGlobalStore } from "@/app/stores/global";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import AppTopMenuItem from "./AppTopMenuItem.vue";
import { resolveIcon } from "./icon-map";

const route = useRoute();
const authStore = useAuthStore();
const globalStore = useGlobalStore();
const appTitle = import.meta.env.VITE_GLOB_APP_TITLE || "Aster Admin";
const activeMenuPath = computed(() => String(route.meta.activeMenu || route.path));

function resolveMenuIcon(menu: AdminMenu) {
  return resolveIcon(menu.icon) || Circle;
}

function rootMenuClass(menu: AdminMenu) {
  return cn(
    "fm-top-menu-link flex h-8 shrink-0 items-center gap-1.5 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50",
    isActive(menu, activeMenuPath.value) && "is-active bg-accent text-accent-foreground"
  );
}

function isActive(menu: AdminMenu, target: string): boolean {
  return target === menu.path || target.startsWith(`${menu.path}/`) || Boolean(menu.children?.some(child => isActive(child, target)));
}
</script>
