<template>
  <header class="fm-topbar sticky top-0 z-20">
    <div class="flex h-14 items-center gap-3 px-4 lg:px-6">
      <Button class="lg:hidden" variant="outline" size="icon" @click="emit('openMenu')">
        <Menu class="size-4" />
        <span class="sr-only">打开菜单</span>
      </Button>

      <Button
        v-if="globalStore.layoutMode === 'sidebar'"
        class="hidden size-8 lg:inline-flex"
        variant="ghost"
        size="icon"
        @click="globalStore.toggleSidebar()"
      >
        <PanelLeftClose v-if="!globalStore.sidebarCollapsed" class="size-4" />
        <PanelLeftOpen v-else class="size-4" />
        <span class="sr-only">切换侧栏</span>
      </Button>

      <Separator v-if="globalStore.layoutMode === 'sidebar'" orientation="vertical" class="hidden h-5 lg:block" />

      <Breadcrumb class="hidden md:block">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink as-child>
              <RouterLink to="/home/index" class="text-muted-foreground hover:text-foreground">工作台</RouterLink>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <template v-for="(item, index) in breadcrumbItems" :key="item.path">
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage v-if="index === breadcrumbItems.length - 1" class="font-medium text-foreground">{{
                item.title
              }}</BreadcrumbPage>
              <BreadcrumbLink v-else as-child>
                <RouterLink :to="item.path" class="text-muted-foreground hover:text-foreground">{{ item.title }}</RouterLink>
              </BreadcrumbLink>
            </BreadcrumbItem>
          </template>
        </BreadcrumbList>
      </Breadcrumb>

      <button
        type="button"
        class="ml-auto hidden h-8 w-56 cursor-pointer items-center gap-2 rounded-md border border-input bg-muted/60 px-3 text-left text-sm text-muted-foreground transition-colors hover:bg-muted md:flex"
        @click="commandOpen = true"
      >
        <Search class="size-3.5 shrink-0" />
        <span class="min-w-0 flex-1 truncate">搜索菜单或路径</span>
        <kbd
          class="pointer-events-none hidden h-5 select-none items-center gap-1 rounded border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground sm:inline-flex"
        >
          <span>⌘</span>K
        </kbd>
      </button>

      <div class="ml-auto flex items-center gap-1 md:ml-0">
        <LayoutModePicker />
        <ThemeColorPicker />

        <Button class="size-8" variant="ghost" size="icon" @click="globalStore.toggleDark()">
          <Sun v-if="globalStore.isDark" class="size-4" />
          <Moon v-else class="size-4" />
          <span class="sr-only">切换主题</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button class="size-8 rounded-full" variant="ghost" size="icon">
              <Avatar class="size-7">
                <AvatarImage v-if="authStore.userInfo.avatar" :src="authStore.userInfo.avatar" />
                <AvatarFallback class="bg-primary text-[11px] font-semibold text-primary-foreground">
                  {{ avatarFallback }}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-60">
            <DropdownMenuLabel class="p-2 font-normal">
              <div class="flex flex-col gap-0.5">
                <span class="text-sm font-semibold">{{ displayName }}</span>
                <span class="text-xs text-muted-foreground">{{ maskedPhone }}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem class="cursor-pointer" @click="profileOpen = true">
              <UserRound class="size-4" />
              <span>个人信息</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem class="cursor-pointer text-destructive focus:text-destructive" @click="handleLogout">
              <LogOut class="size-4" />
              <span>退出登录</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>

    <AppCommandMenu v-model:open="commandOpen" />
    <AccountProfileDrawer v-model:open="profileOpen" />
  </header>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue-sonner";
import { RouterLink, useRoute, useRouter } from "vue-router";
import { LogOut, Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun, UserRound } from "lucide-vue-next";
import { logout } from "@/app/api/authorization";
import { useAuthStore } from "@/app/stores/auth";
import { useGlobalStore } from "@/app/stores/global";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { requestAdminConfirm } from "@/shared/admin/confirm";
import AccountProfileDrawer from "./AccountProfileDrawer.vue";
import AppCommandMenu from "./AppCommandMenu.vue";
import LayoutModePicker from "./LayoutModePicker.vue";
import ThemeColorPicker from "./ThemeColorPicker.vue";
import { getAvatarFallback, getUserDisplayName, maskPhoneNumber } from "./user-display";

const emit = defineEmits<{
  openMenu: [];
}>();

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const globalStore = useGlobalStore();
const commandOpen = ref(false);
const profileOpen = ref(false);

const currentTitle = computed(() => String(route.meta.title ?? "后台"));
const displayName = computed(() => getUserDisplayName(authStore.userInfo));
const avatarFallback = computed(() => getAvatarFallback(authStore.userInfo));
const maskedPhone = computed(() => maskPhoneNumber(authStore.userInfo.phone));
const breadcrumbItems = computed(() => {
  const activePath = String(route.meta.activeMenu || route.path);
  const fromMenu = authStore.getBreadcrumb(activePath);

  if (fromMenu.length) {
    return fromMenu
      .filter(item => item.path !== "/home/index")
      .map(item => ({
        path: item.path,
        title: item.title
      }));
  }

  return [
    {
      path: route.path,
      title: currentTitle.value
    }
  ];
});

async function handleLogout() {
  const confirmed = await requestAdminConfirm({
    title: "退出登录",
    message: "确认退出当前账号？",
    confirmText: "退出",
    variant: "destructive"
  });

  if (!confirmed) return;

  try {
    await logout();
  } finally {
    authStore.clearSession();
  }

  toast.success("已退出登录");
  await router.replace("/login");
}
</script>
