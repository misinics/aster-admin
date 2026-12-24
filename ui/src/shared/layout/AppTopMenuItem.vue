<template>
  <DropdownMenuSub v-if="hasChildren">
    <DropdownMenuSubTrigger :class="cn('gap-2', active && 'text-primary')">
      <component :is="resolvedIcon" class="size-4 shrink-0" />
      <span class="min-w-0 flex-1 truncate">{{ menu.title }}</span>
    </DropdownMenuSubTrigger>
    <DropdownMenuSubContent class="w-52">
      <AppTopMenuItem v-for="child in menu.children" :key="child.path" :menu="child" />
    </DropdownMenuSubContent>
  </DropdownMenuSub>

  <DropdownMenuItem v-else as-child :class="cn('cursor-pointer', active && 'text-primary')">
    <RouterLink :to="menu.path" class="flex w-full items-center gap-2">
      <component :is="resolvedIcon" class="size-4 shrink-0" />
      <span class="min-w-0 flex-1 truncate">{{ menu.title }}</span>
    </RouterLink>
  </DropdownMenuItem>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { Circle } from "lucide-vue-next";
import type { AdminMenu } from "@/app/stores/auth";
import {
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { resolveIcon } from "./icon-map";

defineOptions({
  name: "AppTopMenuItem"
});

const props = defineProps<{
  menu: AdminMenu;
}>();

const route = useRoute();
const hasChildren = computed(() => Boolean(props.menu.children?.length));
const resolvedIcon = computed(() => resolveIcon(props.menu.icon) || Circle);
const activeMenuPath = computed(() => String(route.meta.activeMenu || route.path));
const active = computed(() => isActive(props.menu, activeMenuPath.value));

function isActive(menu: AdminMenu, target: string): boolean {
  return target === menu.path || target.startsWith(`${menu.path}/`) || Boolean(menu.children?.some(child => isActive(child, target)));
}
</script>
