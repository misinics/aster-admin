<template>
  <div class="flex h-9 items-center rounded-md border border-input bg-transparent shadow-xs transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
    <input
      :value="startValue"
      type="datetime-local"
      :disabled="disabled"
      class="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none disabled:cursor-not-allowed disabled:opacity-50"
      aria-label="开始时间"
      @input="emitValue('start', $event)"
    />
    <ArrowRight class="size-4 shrink-0 text-muted-foreground" />
    <input
      :value="endValue"
      type="datetime-local"
      :disabled="disabled"
      class="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none disabled:cursor-not-allowed disabled:opacity-50"
      aria-label="结束时间"
      @input="emitValue('end', $event)"
    />
  </div>
</template>

<script setup lang="ts">
import { ArrowRight } from "lucide-vue-next";

defineProps<{
  startValue?: string | number | null;
  endValue?: string | number | null;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  "update:startValue": [string];
  "update:endValue": [string];
}>();

function emitValue(type: "start" | "end", event: Event) {
  const value = (event.target as HTMLInputElement).value;
  if (type === "start") {
    emit("update:startValue", value);
  } else {
    emit("update:endValue", value);
  }
}
</script>