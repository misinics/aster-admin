<template>
  <aside
    :class="
      cn(
        'fm-sidebar-panel flex h-dvh shrink-0 flex-col text-sidebar-foreground transition-[width] duration-200 ease-out',
        globalStore.sidebarTheme === 'dark' && 'is-dark',
        props.embedded ? 'w-full border-0' : 'border-r',
        globalStore.sidebarCollapsed && !props.embedded ? 'w-[48px]' : 'w-[256px]'
      )
    "
  >
    <div class="flex flex-col gap-2 p-2">
      <div
        :class="
          cn(
            'fm-sidebar-brand flex h-12 items-center gap-2 rounded-md px-2',
            globalStore.sidebarCollapsed && !props.embedded && 'justify-center px-0'
          )
        "
      >
        <img
          v-if="showFullLogo"
          :src="globalStore.clientFullLogoUrl"
          :alt="appTitle"
          class="h-7 min-w-0 max-w-[200px] object-contain"
        >
        <template v-else>
          <div class="fm-brand-mark flex size-8 shrink-0 items-center justify-center rounded-md">
            <img
              v-if="globalStore.clientThumbnailLogoUrl"
              :src="globalStore.clientThumbnailLogoUrl"
              :alt="appTitle"
              class="size-full rounded-md object-cover"
            >
            <Command v-else class="size-4" />
          </div>
          <div v-if="!globalStore.sidebarCollapsed || props.embedded" class="grid min-w-0 flex-1 text-left text-sm leading-tight">
            <span class="truncate font-semibold">{{ appTitle }}</span>
            <span class="truncate text-xs text-sidebar-foreground/60">Admin Console</span>
          </div>
        </template>
      </div>
    </div>

    <nav class="fm-sidebar-scroll flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
      <div class="flex w-full min-w-0 flex-col">
        <div v-if="!globalStore.sidebarCollapsed || props.embedded" class="flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium text-sidebar-foreground/70">
          工作区
        </div>
        <ul class="flex w-full min-w-0 flex-col gap-1">
          <li v-for="menu in authStore.showMenuList" :key="menu.path">
            <AppSidebarMenuItem
              :collapsed="globalStore.sidebarCollapsed"
              :embedded="props.embedded"
              :menu="menu"
              @navigate="emit('navigate')"
            />
          </li>
        </ul>
      </div>
    </nav>

    <div class="flex flex-col gap-2 p-2">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <button
            type="button"
            :class="
              cn(
                'flex h-12 w-full items-center gap-2 rounded-md p-2 text-left transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground',
                globalStore.sidebarCollapsed && !props.embedded && 'size-8 justify-center p-2'
              )
            "
          >
            <Avatar class="size-8 shrink-0 rounded-md">
              <AvatarImage v-if="authStore.userInfo.avatar" :src="authStore.userInfo.avatar" />
              <AvatarFallback class="rounded-md bg-primary text-xs font-semibold text-primary-foreground">
                {{ avatarFallback }}
              </AvatarFallback>
            </Avatar>
            <div v-if="!globalStore.sidebarCollapsed || props.embedded" class="grid min-w-0 flex-1 text-left text-sm leading-tight">
              <span class="truncate font-medium">{{ displayName }}</span>
              <span class="truncate text-xs text-sidebar-foreground/60">{{ visibleMenuCount }} 项菜单</span>
            </div>
            <ChevronsUpDown v-if="!globalStore.sidebarCollapsed || props.embedded" class="ml-auto size-4 shrink-0 text-sidebar-foreground/60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="top" class="w-56">
          <DropdownMenuLabel class="font-normal">
            <div class="flex flex-col gap-0.5">
              <span class="text-sm font-semibold">{{ displayName }}</span>
              <span class="text-xs text-muted-foreground">{{ authStore.userInfo.phone || "" }}</span>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { ChevronsUpDown, Command } from "lucide-vue-next";
import { useAuthStore } from "@/app/stores/auth";
import { useGlobalStore } from "@/app/stores/global";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import AppSidebarMenuItem from "./AppSidebarMenuItem.vue";
import { getAvatarFallback, getUserDisplayName } from "./user-display";

const props = withDefaults(
  defineProps<{
    embedded?: boolean;
  }>(),
  {
    embedded: false
  }
);

const emit = defineEmits<{
  navigate: [];
}>();

const authStore = useAuthStore();
const globalStore = useGlobalStore();
const appTitle = import.meta.env.VITE_GLOB_APP_TITLE || "Aster Admin";
const showFullLogo = computed(() => Boolean(globalStore.clientFullLogoUrl && (!globalStore.sidebarCollapsed || props.embedded)));
const displayName = computed(() => getUserDisplayName(authStore.userInfo));
const avatarFallback = computed(() => getAvatarFallback(authStore.userInfo));
const visibleMenuCount = computed(() => authStore.flatMenuList.filter(menu => !menu.meta.isHide).length);
</script>
