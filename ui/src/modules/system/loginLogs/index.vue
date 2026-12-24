<template>
  <AdminProTable
    title="登录日志"
    :columns="columns"
    :request-api="getLoginLogPage"
    table-min-width="1180px"
  >
    <template #statusCode="{ row }">
      <Badge :variant="statusVariant(row.statusCode)">
        {{ row.statusCode ?? "-" }}
      </Badge>
    </template>
  </AdminProTable>
</template>

<script setup lang="ts">
import { Badge, type BadgeVariants } from "@/components/ui/badge";
import { AdminProTable, type AdminColumn } from "@/shared/admin";
import { getLoginLogPage } from "../api/foundation";
import type { LogInfo } from "../api/types";

const columns: AdminColumn<LogInfo>[] = [
  { prop: "username", label: "账号", search: { type: "input", placeholder: "请输入账号" } },
  { prop: "action", label: "事件" },
  { prop: "statusCode", label: "状态码", align: "center", search: { type: "number", placeholder: "状态码" } },
  { prop: "message", label: "消息" },
  { prop: "ip", label: "IP", search: { type: "input", placeholder: "请输入 IP" } },
  { prop: "userAgent", label: "UserAgent" },
  { prop: "traceId", label: "TraceId" },
  { prop: "createdAt", label: "时间" }
];

function statusVariant(statusCode?: number | null): BadgeVariants["variant"] {
  if (!statusCode) return "secondary";
  if (statusCode >= 500) return "destructive";
  if (statusCode >= 400) return "warning";
  return "success";
}
</script>
