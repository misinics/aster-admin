<template>
  <AdminProTable
    title="字典列表"
    :columns="columns"
    :request-api="getDictList"
    :pageable="false"
    table-min-width="860px"
  >
    <template #items="{ row }">
      <span>{{ row.items?.map(item => `${item.label}:${item.value}`).join(", ") || "-" }}</span>
    </template>
    <template #enabled="{ row }">
      <StatusBadge :value="row.enabled" />
    </template>
  </AdminProTable>
</template>

<script setup lang="ts">
import { AdminProTable, StatusBadge, type AdminColumn } from "@/shared/admin";
import { getDictList } from "../api/foundation";
import type { DictInfo } from "../api/types";

const columns: AdminColumn<DictInfo>[] = [
  { prop: "code", label: "字典编码" },
  { prop: "name", label: "字典名称" },
  { prop: "description", label: "描述" },
  { prop: "enabled", label: "状态", align: "center" },
  { prop: "items", label: "字典项" }
];
</script>
