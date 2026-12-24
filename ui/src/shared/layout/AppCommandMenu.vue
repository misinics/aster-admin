<template>
  <Teleport to="body">
    <Transition name="fm-command-dialog">
      <div
        v-if="open"
        class="fixed inset-0 z-50 bg-foreground/32 px-3 py-6 backdrop-blur-sm"
        @click.self="close"
      >
        <div class="mx-auto mt-[8vh] w-[min(680px,100%)] overflow-hidden rounded-xl border border-border/80 bg-background shadow-[0_28px_80px_rgb(15_23_42_/_0.22)]">
          <div class="flex items-center gap-2 border-b border-border/70 bg-card/82 px-3 py-3">
            <Search class="size-5 shrink-0 text-muted-foreground" />
            <input
              ref="inputRef"
              v-model="keyword"
              class="h-10 min-w-0 flex-1 bg-transparent text-[15px] font-medium text-foreground outline-none placeholder:text-muted-foreground"
              placeholder="搜索菜单名称或路径"
              @keydown="handleKeydown"
            >
            <Button variant="ghost" size="icon-sm" type="button" @click="close">
              <X class="size-4" />
              <span class="sr-only">关闭</span>
            </Button>
          </div>

          <div class="max-h-[min(560px,62vh)] overflow-y-auto p-2">
            <template v-if="visibleMenus.length">
              <button
                v-for="(menu, index) in visibleMenus"
                :key="menu.path"
                type="button"
                :class="
                  cn(
                    'flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors duration-150',
                    index === activeIndex
                      ? 'border-primary/40 bg-primary/10 text-primary shadow-[var(--shadow-xs)]'
                      : 'border-transparent hover:border-border hover:bg-accent/70'
                  )
                "
                @mouseenter="activeIndex = index"
                @click="selectMenu(menu)"
              >
                <span class="flex min-w-0 items-center gap-3">
                  <span
                    :class="
                      cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-md border',
                        index === activeIndex ? 'border-primary/35 bg-background text-primary' : 'border-border bg-card text-muted-foreground'
                      )
                    "
                  >
                    <component :is="resolveMenuIcon(menu)" class="size-4" />
                  </span>
                  <span class="min-w-0">
                    <span class="block truncate text-sm font-semibold text-foreground">{{ menu.title }}</span>
                    <span class="mt-0.5 block truncate text-xs text-muted-foreground">{{ menuTrail(menu) }}</span>
                  </span>
                </span>
                <span class="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
                  <span class="max-w-[180px] truncate font-mono">{{ menu.path }}</span>
                  <CornerDownLeft class="size-3.5" />
                </span>
              </button>
            </template>

            <div v-else class="grid place-items-center px-4 py-12 text-center">
              <div class="flex size-12 items-center justify-center rounded-full border bg-card text-muted-foreground">
                <SearchX class="size-5" />
              </div>
              <div class="mt-3 text-sm font-semibold text-foreground">暂无菜单</div>
              <div class="mt-1 text-xs text-muted-foreground">没有匹配到 “{{ keyword }}”</div>
            </div>
          </div>

          <div class="flex items-center border-t border-border/70 bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <span>{{ keyword ? `匹配 ${visibleMenus.length} 项` : `菜单 ${menuList.length} 项` }}</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import {
  CornerDownLeft,
  FileText,
  Search,
  SearchX,
  X
} from "lucide-vue-next";
import { useAuthStore, type AdminMenu } from "@/app/stores/auth";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { resolveIcon } from "./icon-map";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  "update:open": [boolean];
}>();

const router = useRouter();
const authStore = useAuthStore();
const inputRef = ref<HTMLInputElement | null>(null);
const keyword = ref("");
const activeIndex = ref(0);

const menuList = computed(() => authStore.flatMenuList.filter(menu => !menu.meta.isHide));
const visibleMenus = computed(() => {
  const value = keyword.value.trim().toLowerCase();
  const source = menuList.value;

  if (!value) return source.slice(0, 8);

  return source.filter(menu => {
    const title = menu.title.toLowerCase();
    const path = menu.path.toLowerCase();
    return title.includes(value) || path.includes(value);
  });
});

watch(
  () => props.open,
  open => {
    if (!open) return;
    keyword.value = "";
    activeIndex.value = 0;
    void nextTick(() => inputRef.value?.focus());
  }
);

watch(visibleMenus, () => {
  activeIndex.value = 0;
});

function openDialog() {
  emit("update:open", true);
}

function close() {
  emit("update:open", false);
}

function handleGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openDialog();
  }
}

function handleKeydown(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
    close();
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    moveActive(1);
    return;
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    moveActive(-1);
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    const menu = visibleMenus.value[activeIndex.value];
    if (menu) selectMenu(menu);
  }
}

function moveActive(direction: number) {
  const total = visibleMenus.value.length;
  if (!total) return;
  activeIndex.value = (activeIndex.value + direction + total) % total;
}

function selectMenu(menu: AdminMenu) {
  if (menu.meta.isLink) {
    window.open(menu.meta.isLink, "_blank");
  } else {
    void router.push(menu.path);
  }

  close();
}

function menuTrail(menu: AdminMenu) {
  const trail = authStore.getBreadcrumb(menu.path);
  return trail.length ? trail.map(item => item.title).join(" / ") : menu.path;
}

function resolveMenuIcon(menu: AdminMenu) {
  return resolveIcon(menu.icon) || FileText;
}

onMounted(() => {
  window.addEventListener("keydown", handleGlobalKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", handleGlobalKeydown);
});
</script>

<style scoped>
.fm-command-dialog-enter-active,
.fm-command-dialog-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms ease;
}

.fm-command-dialog-enter-from,
.fm-command-dialog-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
