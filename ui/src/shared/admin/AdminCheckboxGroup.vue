<template>
  <div class="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
    <label
      v-for="option in options"
      :key="String(option.value)"
      :class="
        cn(
          'flex min-w-0 items-center gap-2 rounded-[var(--radius)] border bg-card/70 px-3 py-2 text-sm transition-colors',
          selected(option.value) ? 'border-primary/45 bg-primary/10 text-primary' : 'border-input',
          disabled || option.disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-primary/35 hover:bg-primary/5'
        )
      "
    >
      <Checkbox
        :model-value="selected(option.value)"
        :disabled="disabled || option.disabled"
        @update:model-value="value => toggle(option.value, Boolean(value))"
      />
      <span class="truncate">{{ option.label }}</span>
    </label>
  </div>
</template>

<script setup lang="ts">
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { AdminOption } from "./types";

const props = withDefaults(
  defineProps<{
    modelValue: Array<string | number>;
    options: AdminOption[];
    disabled?: boolean;
  }>(),
  {
    disabled: false
  }
);

const emit = defineEmits<{
  "update:modelValue": [Array<string | number>];
}>();

function selected(value: string | number | boolean) {
  return props.modelValue.map(String).includes(String(value));
}

function toggle(value: string | number | boolean, checked: boolean) {
  if (typeof value === "boolean") return;

  const next = props.modelValue.filter(item => String(item) !== String(value));
  if (checked) next.push(value);
  emit("update:modelValue", next);
}
</script>
