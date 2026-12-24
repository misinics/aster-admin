<template>
  <aside class="overflow-hidden rounded-lg border bg-card shadow-xs">
    <div class="border-b px-4 py-3">
      <div class="flex items-center gap-2">
        <div class="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Network class="size-4" />
        </div>
        <div class="min-w-0">
          <h2 class="text-sm font-semibold text-foreground">组织架构</h2>
          <p class="text-xs text-muted-foreground">按部门查看用户</p>
        </div>
      </div>
    </div>

    <div class="max-h-[calc(100vh-13rem)] overflow-y-auto p-2">
      <button type="button" :class="nodeClass(modelValue === undefined)" @click="select(undefined)">
        <span class="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
          <UsersRound class="size-3.5" />
        </span>
        <span class="truncate">全部用户</span>
      </button>

      <div v-if="flatNodes.length" class="mt-1 space-y-0.5">
        <button
          v-for="node in flatNodes"
          :key="node.id"
          type="button"
          :class="nodeClass(modelValue === node.id, node.enabled === false)"
          :style="{ paddingLeft: `${10 + node.depth * 18}px` }"
          @click="select(node.id)"
        >
          <span
            class="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
            @click.stop="toggle(node)"
          >
            <ChevronDown v-if="node.hasChildren && node.expanded" class="size-3.5" />
            <ChevronRight v-else-if="node.hasChildren" class="size-3.5" />
            <Building2 v-else class="size-3.5" />
          </span>
          <span class="min-w-0 flex-1 truncate text-left">{{ node.name }}</span>
          <span v-if="node.enabled === false" class="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
            停用
          </span>
        </button>
      </div>

      <div v-else class="px-3 py-8 text-center text-xs text-muted-foreground">当前数据范围内暂无部门</div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Building2, ChevronDown, ChevronRight, Network, UsersRound } from "lucide-vue-next";
import { cn } from "@/lib/utils";
import type { DeptInfo } from "../../api/types";

interface FlatDeptNode extends DeptInfo {
  depth: number;
  hasChildren: boolean;
  expanded: boolean;
}

const props = defineProps<{
  modelValue?: string;
  depts: DeptInfo[];
}>();

const emit = defineEmits<{
  "update:modelValue": [string | undefined];
  select: [string | undefined];
}>();

const collapsedIds = ref<Set<string>>(new Set());
const flatNodes = computed(() => flattenDepts(props.depts));

function flattenDepts(depts: DeptInfo[], depth = 0): FlatDeptNode[] {
  return depts.flatMap(dept => {
    const children = dept.children ?? [];
    const hasChildren = children.length > 0;
    const expanded = hasChildren && !collapsedIds.value.has(dept.id);
    return [{ ...dept, depth, hasChildren, expanded }, ...(expanded ? flattenDepts(children, depth + 1) : [])];
  });
}

function select(deptId?: string) {
  emit("update:modelValue", deptId);
  emit("select", deptId);
}

function toggle(node: FlatDeptNode) {
  if (!node.hasChildren) return;

  const next = new Set(collapsedIds.value);
  if (next.has(node.id)) {
    next.delete(node.id);
  } else {
    next.add(node.id);
  }
  collapsedIds.value = next;
}

function nodeClass(selected: boolean, disabled = false) {
  return cn(
    "flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm transition-colors",
    selected ? "bg-primary/10 font-medium text-primary" : "text-foreground hover:bg-muted/70",
    disabled && "opacity-55"
  );
}
</script>
