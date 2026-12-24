<template>
  <section>
    <div class="space-y-6">
      <div class="flex flex-col gap-2 lg:flex-row lg:items-end lg:justify-between">
        <div class="space-y-0.5">
          <h1 class="text-2xl font-bold tracking-tight text-foreground">工作台</h1>
          <p class="text-sm text-muted-foreground">欢迎回来，{{ username }} · {{ todayText }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <Button as-child variant="outline" size="sm">
            <RouterLink to="/system/menuMange">
              <ListTree class="size-4" />
              菜单配置
            </RouterLink>
          </Button>
          <Button as-child size="sm">
            <RouterLink to="/system/accountManage">
              <Users class="size-4" />
              账号管理
            </RouterLink>
          </Button>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="item in overviewCards"
          :key="item.label"
          class="rounded-lg border bg-card p-4 shadow-xs transition-colors hover:border-foreground/20"
        >
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-medium text-muted-foreground">{{ item.label }}</h3>
            <component :is="item.icon" class="size-4 text-muted-foreground" />
          </div>
          <div class="mt-3 flex items-baseline gap-1.5">
            <span class="text-2xl font-bold tracking-tight text-foreground tabular-nums">{{ item.value }}</span>
            <span class="text-xs text-muted-foreground">{{ item.unit }}</span>
          </div>
          <p class="mt-1 text-xs text-muted-foreground">{{ item.description }}</p>
        </article>
      </div>

      <div class="grid gap-4 lg:grid-cols-7">
        <section class="rounded-lg border bg-card shadow-xs lg:col-span-4">
          <header class="flex items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2 class="text-base font-semibold text-foreground">快捷入口</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">常用页面快速进入</p>
            </div>
            <Sparkles class="size-4 text-muted-foreground" />
          </header>
          <div class="grid gap-2 p-3 md:grid-cols-2">
            <RouterLink
              v-for="item in quickEntries"
              :key="item.path"
              :to="item.path"
              class="group flex items-center gap-3 rounded-md border px-3 py-3 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <div class="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted text-foreground">
                <component :is="item.icon" class="size-4" />
              </div>
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium text-foreground">{{ item.title }}</div>
                <div class="mt-0.5 truncate font-mono text-xs text-muted-foreground">{{ item.path }}</div>
              </div>
              <ChevronRight class="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </RouterLink>
          </div>
        </section>

        <section class="rounded-lg border bg-card shadow-xs lg:col-span-3">
          <header class="flex items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2 class="text-base font-semibold text-foreground">运行状态</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">当前会话与路由状态</p>
            </div>
            <span class="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <span class="relative flex size-2">
                <span class="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-60" />
                <span class="relative inline-flex size-2 rounded-full bg-success" />
              </span>
              Online
            </span>
          </header>
          <div class="space-y-3 p-5">
            <div>
              <div class="flex items-center justify-between text-xs">
                <span class="text-muted-foreground">系统就绪度</span>
                <span class="font-mono font-medium tabular-nums text-foreground">{{ signalScore }}%</span>
              </div>
              <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                <div class="h-full rounded-full bg-foreground/80 transition-all" :style="{ width: `${signalScore}%` }" />
              </div>
            </div>
            <div class="space-y-2 border-t pt-3">
              <div
                v-for="item in statusRows"
                :key="item.label"
                class="flex items-center justify-between gap-3 text-sm"
              >
                <div class="flex min-w-0 items-center gap-2 text-muted-foreground">
                  <component :is="item.icon" class="size-3.5" />
                  <span class="truncate">{{ item.label }}</span>
                </div>
                <span :class="item.className">{{ item.value }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div class="grid gap-4 lg:grid-cols-7">
        <section class="rounded-lg border bg-card shadow-xs lg:col-span-4">
          <header class="flex items-center justify-between gap-3 border-b px-5 py-4">
            <div>
              <h2 class="text-base font-semibold text-foreground">最近访问</h2>
              <p class="mt-0.5 text-xs text-muted-foreground">标签页记录会同步到这里</p>
            </div>
            <History class="size-4 text-muted-foreground" />
          </header>
          <div v-if="recentTabs.length" class="divide-y">
            <div
              v-for="tab in recentTabs"
              :key="tab.path"
              class="flex items-center justify-between gap-3 px-5 py-3"
            >
              <div class="min-w-0 flex-1">
                <div class="truncate text-sm font-medium text-foreground">{{ tab.title }}</div>
                <div class="mt-0.5 truncate font-mono text-xs text-muted-foreground">{{ tab.path }}</div>
              </div>
              <Button as-child variant="ghost" size="sm">
                <RouterLink :to="tab.path">
                  打开
                  <ChevronRight class="size-3.5" />
                </RouterLink>
              </Button>
            </div>
          </div>
          <div v-else class="px-5 py-10 text-center text-sm text-muted-foreground">
            暂无最近访问页面
          </div>
        </section>

        <section class="rounded-lg border bg-card shadow-xs lg:col-span-3">
          <header class="border-b px-5 py-4">
            <h2 class="text-base font-semibold text-foreground">权限概览</h2>
            <p class="mt-0.5 text-xs text-muted-foreground">菜单、资源与按钮权限汇总</p>
          </header>
          <div class="space-y-4 p-5">
            <div v-for="item in permissionBars" :key="item.label">
              <div class="flex items-center justify-between text-sm">
                <span class="text-muted-foreground">{{ item.label }}</span>
                <span class="font-mono font-medium tabular-nums text-foreground">{{ item.value }}</span>
              </div>
              <div class="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
                <div class="h-full rounded-full bg-foreground/80 transition-all" :style="{ width: item.progress }" />
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, type Component } from "vue";
import { RouterLink } from "vue-router";
import {
  ChevronRight,
  Database,
  FileStack,
  History,
  KeyRound,
  LayoutDashboard,
  ListTree,
  LockKeyhole,
  Route,
  ShieldCheck,
  Sparkles,
  Users
} from "lucide-vue-next";
import { useAuthStore, type AdminMenu } from "@/app/stores/auth";
import { useTabsStore } from "@/app/stores/tabs";
import { Button } from "@/components/ui/button";

interface QuickEntry {
  title: string;
  path: string;
  icon: Component;
}

const authStore = useAuthStore();
const tabsStore = useTabsStore();

const username = computed(() => authStore.userInfo.username || "运营管理员");
const todayText = new Intl.DateTimeFormat("zh-CN", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long"
}).format(new Date());

const flatMenus = computed(() => flattenMenus(authStore.showMenuList));
const visibleLeafMenus = computed(() =>
  flatMenus.value.filter(menu => !menu.children?.length && !menu.meta.isHide && menu.path !== "/home/index")
);
const buttonPermissionCount = computed(() =>
  Object.values(authStore.authButtonList).reduce((total, items) => total + items.length, 0)
);
const signalScore = computed(() => {
  const readyScore = authStore.remoteRoutesReady ? 42 : 18;
  const tokenScore = authStore.token ? 28 : 8;
  const menuScore = Math.min(18, flatMenus.value.length * 2);
  const permissionScore = Math.min(12, buttonPermissionCount.value);

  return Math.min(100, readyScore + tokenScore + menuScore + permissionScore);
});

const overviewCards = computed(() => [
  {
    label: "授权菜单",
    value: String(flatMenus.value.length),
    unit: "项",
    icon: ListTree,
    description: "来自授权接口的菜单树"
  },
  {
    label: "可访问页面",
    value: String(visibleLeafMenus.value.length),
    unit: "页",
    icon: FileStack,
    description: "已生成动态路由的叶子页面"
  },
  {
    label: "角色权限",
    value: String(authStore.userInfo.roles?.length ?? 0),
    unit: "个",
    icon: Database,
    description: "当前账号绑定的角色集合"
  },
  {
    label: "按钮权限",
    value: String(buttonPermissionCount.value),
    unit: "个",
    icon: KeyRound,
    description: "当前账号可用操作集合"
  }
]);

const statusRows = computed(() => [
  {
    label: "动态路由",
    value: authStore.remoteRoutesReady ? "已就绪" : "加载中",
    icon: Route,
    className: authStore.remoteRoutesReady
      ? "inline-flex items-center gap-1.5 text-xs font-medium text-foreground before:size-1.5 before:rounded-full before:bg-success before:content-['']"
      : "inline-flex items-center gap-1.5 text-xs font-medium text-foreground before:size-1.5 before:rounded-full before:bg-warning before:content-['']"
  },
  {
    label: "授权身份",
    value: authStore.token ? "已登录" : "未登录",
    icon: LockKeyhole,
    className: authStore.token
      ? "inline-flex items-center gap-1.5 text-xs font-medium text-foreground before:size-1.5 before:rounded-full before:bg-success before:content-['']"
      : "inline-flex items-center gap-1.5 text-xs font-medium text-foreground before:size-1.5 before:rounded-full before:bg-warning before:content-['']"
  },
  {
    label: "接口基址",
    value: import.meta.env.VITE_API_BASE_URL || "/api/v1",
    icon: ShieldCheck,
    className: "max-w-[150px] truncate font-mono text-xs text-muted-foreground"
  }
]);

const fallbackEntries: QuickEntry[] = [
  {
    title: "菜单管理",
    path: "/system/menuMange",
    icon: ListTree
  },
  {
    title: "角色管理",
    path: "/system/roleManage",
    icon: ShieldCheck
  },
  {
    title: "账号管理",
    path: "/system/accountManage",
    icon: Users
  },
  {
    title: "文件管理",
    path: "/system/fileManage",
    icon: Database
  }
];

const quickEntries = computed<QuickEntry[]>(() => {
  const remoteEntries = visibleLeafMenus.value.slice(0, 6).map(menu => ({
    title: menu.title,
    path: menu.path,
    icon: resolveEntryIcon(menu.icon)
  }));

  return remoteEntries.length ? remoteEntries : fallbackEntries;
});

const recentTabs = computed(() =>
  tabsStore.visitedTabs
    .filter(tab => tab.path !== "/home/index")
    .slice(-5)
    .reverse()
);

const permissionBars = computed(() => [
  {
    label: "菜单覆盖",
    value: `${flatMenus.value.length} 项`,
    progress: progressWidth(flatMenus.value.length, 24)
  },
  {
    label: "角色覆盖",
    value: `${authStore.userInfo.roles?.length ?? 0} 个`,
    progress: progressWidth(authStore.userInfo.roles?.length ?? 0, 6)
  },
  {
    label: "按钮覆盖",
    value: `${buttonPermissionCount.value} 个`,
    progress: progressWidth(buttonPermissionCount.value, 48)
  }
]);

function flattenMenus(menus: AdminMenu[]): AdminMenu[] {
  return menus.flatMap(menu => [menu, ...(menu.children ? flattenMenus(menu.children) : [])]);
}

function progressWidth(value: number, max: number) {
  if (value <= 0) return "8%";
  return `${Math.min(100, Math.max(12, Math.round((value / max) * 100)))}%`;
}

function resolveEntryIcon(icon?: string): Component {
  const iconMap: Record<string, Component> = {
    Account: Users,
    Database,
    LockKeyhole,
    Menu: ListTree,
    Route,
    ShieldCheck,
    Users
  };

  return iconMap[icon || ""] || LayoutDashboard;
}
</script>
