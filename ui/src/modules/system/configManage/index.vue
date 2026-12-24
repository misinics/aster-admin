<template>
  <AdminProTable
    title="配置列表"
    :columns="columns"
    :request-api="getConfigList"
    :pageable="false"
    table-min-width="860px"
  >
    <template #value="{ row }">
      <code class="block max-w-[420px] truncate rounded bg-muted px-2 py-1 text-xs">{{ stringifyValue(row.value) }}</code>
    </template>
  </AdminProTable>
</template>

<script setup lang="ts">
import { AdminProTable, type AdminColumn } from "@/shared/admin";
import { getConfigList } from "../api/foundation";
import type { ConfigInfo } from "../api/types";

const columns: AdminColumn<ConfigInfo>[] = [
  { prop: "code", label: "配置编码" },
  { prop: "name", label: "配置名称" },
  { prop: "value", label: "配置值" },
  { prop: "description", label: "描述" }
];

function stringifyValue(value: unknown) {
  if (typeof value === "string") return value;
  return JSON.stringify(value);
}
</script>
