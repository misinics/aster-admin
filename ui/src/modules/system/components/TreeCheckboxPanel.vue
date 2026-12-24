<template>
  <section class="rounded-[var(--radius)] border bg-card">
    <div class="flex items-center justify-between border-b px-3 py-2">
      <div class="min-w-0">
        <h3 class="truncate text-sm font-semibold">{{ title }}</h3>
        <p class="mt-0.5 text-xs text-muted-foreground">已选择 {{ selectedValue.length }} 项</p>
      </div>
      <div class="flex gap-2">
        <Button type="button" variant="outline" size="xs" :disabled="disabled" @click="selectAll">全选</Button>
        <Button type="button" variant="ghost" size="xs" :disabled="disabled" @click="clearAll">清空</Button>
      </div>
    </div>

    <div class="max-h-[420px] overflow-y-auto p-2">
      <label
        v-for="node in flatNodes"
        :key="String(node.id)"
        :class="
          cn(
            'flex min-w-0 items-center gap-2 rounded px-2 py-1.5 text-sm transition-colors',
            checked(node.id) ? 'bg-primary/10 text-primary' : 'hover:bg-accent/70',
            disabled || node.disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
          )
        "
        :style="{ paddingLeft: `${8 + node.depth * 18}px` }"
      >
        <Checkbox
          :model-value="checked(node.id)"
          :disabled="disabled || node.disabled"
          @update:model-value="value => toggle(node, Boolean(value))"
        />
        <span class="truncate">{{ node.label }}</span>
      </label>

      <div v-if="!flatNodes.length" class="py-8 text-center text-sm text-muted-foreground">
        暂无数据
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import {
  normalizeTreeSelection,
  selectAllTreeSelection,
  toggleTreeSelection,
  type TreeSelectionId,
  type TreeSelectionNode
} from "@/modules/system/utils/treeSelection";

export interface TreeCheckboxNode extends TreeSelectionNode {
  id: TreeSelectionId;
  label: string;
  disabled?: boolean;
  children?: TreeCheckboxNode[];
}

interface FlatTreeCheckboxNode extends TreeCheckboxNode {
  depth: number;
}

const props = withDefaults(
  defineProps<{
    title: string;
    nodes: TreeCheckboxNode[];
    modelValue: Array<string | number>;
    disabled?: boolean;
  }>(),
  {
    disabled: false
  }
);

const emit = defineEmits<{
  "update:modelValue": [TreeSelectionId[]];
}>();

const flatNodes = computed(() => flattenNodes(props.nodes));
const selectedValue = computed(() => normalizeTreeSelection(props.modelValue, props.nodes));
const selectedKeys = computed(() => new Set(selectedValue.value.map(String)));

function flattenNodes(nodes: TreeCheckboxNode[], depth = 0): FlatTreeCheckboxNode[] {
  return nodes.flatMap(node => [
    { ...node, depth },
    ...flattenNodes(node.children ?? [], depth + 1)
  ]);
}

function checked(id: string | number) {
  return selectedKeys.value.has(String(id));
}

function toggle(node: TreeCheckboxNode, value: boolean) {
  emit("update:modelValue", toggleTreeSelection(props.modelValue, node, value, props.nodes));
}

function selectAll() {
  emit("update:modelValue", selectAllTreeSelection(props.nodes));
}

function clearAll() {
  emit("update:modelValue", []);
}
</script>
