<template>
  <button
    v-if="clickable"
    type="button"
    class="inline-flex"
    :disabled="disabled"
    @click="emit('click')"
  >
    <Badge :variant="badgeVariant">{{ label }}</Badge>
  </button>
  <Badge v-else :variant="badgeVariant">{{ label }}</Badge>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Badge } from "@/components/ui/badge";

const props = withDefaults(
  defineProps<{
    value?: string | boolean | number;
    clickable?: boolean;
    disabled?: boolean;
  }>(),
  {
    value: "",
    clickable: false,
    disabled: false
  }
);

const emit = defineEmits<{
  click: [];
}>();

const label = computed(() => {
  if (props.value === "ENABLED" || props.value === true || props.value === "PUBLISH" || props.value === "PUBLISHED") {
    return "启用";
  }
  if (props.value === "DISABLED" || props.value === false) return "禁用";
  if (props.value === "DELETED") return "已删除";
  if (props.value === "UNPUBLISHED") return "未上架";
  return props.value ? String(props.value) : "未知";
});

const badgeVariant = computed(() => {
  if (props.value === "ENABLED" || props.value === true || props.value === "PUBLISH" || props.value === "PUBLISHED") {
    return "success";
  }
  if (props.value === "DISABLED" || props.value === false || props.value === "DELETED") return "destructive";
  if (props.value === "UNPUBLISHED") return "warning";
  return "secondary";
});
</script>
