<template>
  <div class="space-y-2">
    <div class="flex gap-2">
      <div class="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-[var(--radius)] border border-input bg-card/70 px-3 text-sm shadow-[var(--shadow-xs)]">
        <component :is="selectedIcon" v-if="selectedIcon" class="size-4 shrink-0 text-primary" />
        <span v-if="modelValue" class="truncate text-xs font-medium text-foreground">{{ modelValue }}</span>
        <span v-else class="truncate text-xs text-muted-foreground">请选择图标</span>
      </div>
      <Button type="button" variant="outline" size="icon-sm" :disabled="disabled || !modelValue" @click="selectIcon('')">
        <X class="size-4" />
        <span class="sr-only">清空图标</span>
      </Button>
    </div>

    <Input
      :model-value="search"
      :disabled="disabled"
      placeholder="搜索 lucide 图标"
      @update:model-value="value => search = String(value)"
    />

    <div class="grid max-h-64 grid-cols-2 gap-2 overflow-y-auto rounded-[var(--radius)] border bg-card p-2 md:grid-cols-3">
      <button
        v-for="option in filteredOptions"
        :key="option.name"
        type="button"
        :disabled="disabled"
        :class="
          cn(
            'flex min-w-0 items-center gap-2 rounded border border-transparent px-2 py-1.5 text-left text-xs transition-colors hover:border-primary/30 hover:bg-primary/5 disabled:pointer-events-none disabled:opacity-60',
            option.name === modelValue && 'border-primary/40 bg-primary/10 text-primary'
          )
        "
        @click="selectIcon(option.name)"
      >
        <component :is="option.component" class="size-4 shrink-0" />
        <span class="truncate">{{ option.name }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { X } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { lucideIconOptions, resolveLucideIcon } from "@/shared/icons/lucide";

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    disabled?: boolean;
  }>(),
  {
    modelValue: "",
    disabled: false
  }
);

const emit = defineEmits<{
  "update:modelValue": [string];
}>();

const search = ref("");
const selectedIcon = computed(() => resolveLucideIcon(props.modelValue));
const filteredOptions = computed(() => {
  const keyword = search.value.trim().toLowerCase();
  if (!keyword) return lucideIconOptions;
  return lucideIconOptions.filter(option => option.name.toLowerCase().includes(keyword));
});

function selectIcon(name: string) {
  emit("update:modelValue", name);
}
</script>
