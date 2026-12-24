<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button class="size-8" variant="ghost" size="icon" title="切换首页布局">
        <LayoutPanelLeft v-if="globalStore.layoutMode === 'sidebar'" class="size-4" />
        <LayoutPanelTop v-else class="size-4" />
        <span class="sr-only">切换首页布局</span>
      </Button>
    </DropdownMenuTrigger>

    <DropdownMenuContent align="end" class="w-64 p-2">
      <DropdownMenuLabel>
        <p class="font-semibold">首页布局</p>
        <p class="mt-0.5 text-xs font-normal text-muted-foreground">选择桌面端菜单的展示位置</p>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuItem
        class="cursor-pointer gap-3 p-2.5"
        @click="selectLayout('sidebar')"
      >
        <span class="grid size-9 shrink-0 place-items-center rounded-md border bg-muted/50">
          <LayoutPanelLeft class="size-4" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block font-medium">侧边菜单</span>
          <span class="block text-xs text-muted-foreground">左侧纵向导航</span>
        </span>
        <Check v-if="globalStore.layoutMode === 'sidebar'" class="size-4 text-primary" />
      </DropdownMenuItem>
      <DropdownMenuItem
        class="cursor-pointer gap-3 p-2.5"
        @click="selectLayout('top')"
      >
        <span class="grid size-9 shrink-0 place-items-center rounded-md border bg-muted/50">
          <LayoutPanelTop class="size-4" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block font-medium">顶部菜单</span>
          <span class="block text-xs text-muted-foreground">顶部横向导航</span>
        </span>
        <Check v-if="globalStore.layoutMode === 'top'" class="size-4 text-primary" />
      </DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { Check, LayoutPanelLeft, LayoutPanelTop } from "lucide-vue-next";
import { useGlobalStore, type AdminLayoutMode } from "@/app/stores/global";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const globalStore = useGlobalStore();
const open = ref(false);

function selectLayout(mode: AdminLayoutMode) {
  globalStore.setLayoutMode(mode);
  open.value = false;
}
</script>
