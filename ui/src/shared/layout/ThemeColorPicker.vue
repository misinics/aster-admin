<template>
  <DropdownMenu v-model:open="open">
    <DropdownMenuTrigger as-child>
      <Button class="relative size-8" variant="ghost" size="icon" title="自定义主题色">
        <Palette class="size-4" />
        <span
          class="absolute right-1 bottom-1 size-2 rounded-full border border-background shadow-sm"
          :style="{ backgroundColor: globalStore.primaryColor }"
        />
        <span class="sr-only">自定义主题色</span>
      </Button>
    </DropdownMenuTrigger>

    <DropdownMenuContent align="end" class="w-72 p-3">
      <div class="space-y-3" @click.stop @pointerdown.stop>
        <div>
          <p class="text-sm font-semibold">自定义主题色</p>
          <p class="mt-0.5 text-xs text-muted-foreground">主题色、焦点和菜单选中态会同步更新</p>
        </div>

        <label class="flex cursor-pointer items-center gap-3 rounded-md border bg-muted/40 p-2.5">
          <span
            class="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border shadow-sm"
            :style="{ backgroundColor: globalStore.primaryColor }"
          >
            <input
              class="size-12 cursor-pointer opacity-0"
              type="color"
              :value="globalStore.primaryColor"
              aria-label="选择主题色"
              @input="handleColorInput"
            >
          </span>
          <span class="min-w-0">
            <span class="block text-sm font-medium">点击选择颜色</span>
            <span class="block text-xs text-muted-foreground">支持系统颜色面板精确配置</span>
          </span>
        </label>

        <div class="space-y-1.5">
          <label class="text-xs font-medium" for="theme-color-hex">HEX 颜色值</label>
          <div class="flex gap-2">
            <input
              id="theme-color-hex"
              v-model="draftColor"
              class="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-3 font-mono text-sm uppercase outline-none transition-[border-color,box-shadow] focus:border-ring focus:ring-[3px] focus:ring-ring/30"
              maxlength="7"
              spellcheck="false"
              autocomplete="off"
              aria-label="HEX 主题色"
              :aria-invalid="!isValidColor"
              @keydown.enter.prevent="applyDraftColor"
            >
            <Button size="sm" :disabled="!isValidColor" @click="applyDraftColor">应用</Button>
          </div>
          <p v-if="!isValidColor" class="text-xs text-destructive">请输入格式为 #165DFF 的六位 HEX 颜色值</p>
        </div>

        <div class="space-y-2 border-t pt-3">
          <div>
            <p class="text-xs font-medium">侧栏外观</p>
            <p class="mt-0.5 text-xs text-muted-foreground">深色侧栏仍会跟随当前主题色高亮</p>
          </div>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              class="flex items-center gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors hover:bg-accent"
              :class="globalStore.sidebarTheme === 'dark' ? 'border-primary bg-primary/8 text-foreground ring-1 ring-primary/20' : 'border-border text-muted-foreground'"
              @click="globalStore.setSidebarTheme('dark')"
            >
              <Moon class="size-3.5" />
              <span class="font-medium">深色侧栏</span>
              <Check v-if="globalStore.sidebarTheme === 'dark'" class="ml-auto size-3.5 text-primary" />
            </button>
            <button
              type="button"
              class="flex items-center gap-2 rounded-md border px-3 py-2 text-left text-xs transition-colors hover:bg-accent"
              :class="globalStore.sidebarTheme === 'light' ? 'border-primary bg-primary/8 text-foreground ring-1 ring-primary/20' : 'border-border text-muted-foreground'"
              @click="globalStore.setSidebarTheme('light')"
            >
              <Sun class="size-3.5" />
              <span class="font-medium">浅色侧栏</span>
              <Check v-if="globalStore.sidebarTheme === 'light'" class="ml-auto size-3.5 text-primary" />
            </button>
          </div>
        </div>

        <div class="flex items-center justify-between border-t pt-3">
          <span class="text-xs text-muted-foreground">当前 {{ globalStore.primaryColor }}</span>
          <Button variant="ghost" size="sm" @click="resetColor">
            <RotateCcw class="size-3.5" />
            恢复默认
          </Button>
        </div>
      </div>
    </DropdownMenuContent>
  </DropdownMenu>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Check, Moon, Palette, RotateCcw, Sun } from "lucide-vue-next";
import { useGlobalStore } from "@/app/stores/global";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const HEX_COLOR_PATTERN = /^#[0-9A-F]{6}$/i;
const globalStore = useGlobalStore();
const open = ref(false);
const draftColor = ref(globalStore.primaryColor);
const isValidColor = computed(() => HEX_COLOR_PATTERN.test(draftColor.value.trim()));

watch(
  () => globalStore.primaryColor,
  color => {
    draftColor.value = color;
  }
);

function handleColorInput(event: Event) {
  const input = event.target as HTMLInputElement;
  globalStore.setPrimaryColor(input.value);
}

function applyDraftColor() {
  if (!isValidColor.value) return;
  globalStore.setPrimaryColor(draftColor.value);
  open.value = false;
}

function resetColor() {
  globalStore.resetPrimaryColor();
}
</script>
