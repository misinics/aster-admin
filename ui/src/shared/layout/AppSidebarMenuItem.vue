<template>
  <div>
    <button
      v-if="hasChildren"
      :class="itemClass"
      :aria-expanded="menuOpen"
      type="button"
      @click="toggleOpen"
    >
      <component
        :is="resolvedIcon"
        :class="
          cn(
            'size-4 shrink-0 transition-colors',
            active ? 'text-sidebar-accent-foreground' : 'text-sidebar-foreground/55 group-hover:text-sidebar-foreground'
          )
        "
      />
      <span v-if="!collapsed || embedded" class="truncate">{{ menu.title }}</span>
      <ChevronRight
        v-if="!collapsed || embedded"
        :class="cn('ml-auto size-3.5 shrink-0 text-sidebar-foreground/45 transition-transform duration-200 ease-out', menuOpen && 'rotate-90')"
      />
    </button>

    <RouterLink
      v-else
      :class="itemClass"
      :to="menu.path"
      @click="emit('navigate')"
    >
      <component
        :is="resolvedIcon"
        :class="
          cn(
            'size-4 shrink-0 transition-colors',
            active ? 'text-sidebar-accent-foreground' : 'text-sidebar-foreground/55 group-hover:text-sidebar-foreground'
          )
        "
      />
      <span v-if="!collapsed || embedded" class="truncate">{{ menu.title }}</span>
    </RouterLink>

    <Transition name="fm-sidebar-submenu">
      <div
        v-if="hasChildren && menuOpen && (!collapsed || embedded)"
        class="mx-3.5 mt-1 flex translate-x-px flex-col gap-1 overflow-hidden border-l border-sidebar-border px-2.5 py-0.5"
      >
        <AppSidebarMenuItem
          v-for="child in menu.children"
          :key="child.path"
          :collapsed="collapsed"
          :depth="depth + 1"
          :embedded="embedded"
          :menu="child"
          @navigate="emit('navigate')"
        />
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { RouterLink, useRoute } from "vue-router";
import { ChevronRight, Circle } from "lucide-vue-next";
import type { AdminMenu } from "@/app/stores/auth";
import { cn } from "@/lib/utils";
import { resolveIcon } from "./icon-map";

defineOptions({
  name: "AppSidebarMenuItem"
});

const props = withDefaults(
  defineProps<{
    menu: AdminMenu;
    collapsed?: boolean;
    embedded?: boolean;
    depth?: number;
  }>(),
  {
    collapsed: false,
    embedded: false,
    depth: 0
  }
);

const emit = defineEmits<{
  navigate: [];
}>();

const route = useRoute();

const hasChildren = computed(() => Boolean(props.menu.children?.length));
const resolvedIcon = computed(() => resolveIcon(props.menu.icon) || Circle);
const activeMenuPath = computed(() => String(route.meta.activeMenu || route.path));
const active = computed(() => isActive(props.menu));
const menuOpen = ref(false);
const itemClass = computed(() =>
  cn(
    "fm-sidebar-link group relative flex h-8 w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm transition-[width,height,padding] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring/50",
    props.collapsed && !props.embedded && "size-8! justify-center p-2!",
    props.depth > 0 && "h-7 -translate-x-px px-2",
    active.value && (hasChildren.value ? "is-ancestor" : "is-active")
  )
);

watch(
  () => route.path,
  () => {
    if (active.value) {
      menuOpen.value = true;
    }
  },
  { immediate: true }
);

function toggleOpen() {
  menuOpen.value = !menuOpen.value;
}

function isActive(menu: AdminMenu): boolean {
  const target = activeMenuPath.value;
  return target === menu.path || target.startsWith(`${menu.path}/`) || Boolean(menu.children?.some(child => isActive(child)));
}
</script>
