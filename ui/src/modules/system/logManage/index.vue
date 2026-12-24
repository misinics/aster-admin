<template>
  <div class="space-y-3">
    <AdminProTable
      title="操作日志"
      :columns="columns"
      :request-api="getLogTable"
      table-min-width="1280px"
    >
      <template #statusCode="{ row }">
        <Badge :variant="statusVariant(row.statusCode)">
          {{ row.statusCode ?? "-" }}
        </Badge>
      </template>
      <template #operation="{ row }">
        <AuthButton action="detail" variant="ghost" size="xs" class="text-info hover:bg-info-soft/70 hover:text-info" @click="openDetail(row)">
          <Eye class="size-3.5" />
          详情
        </AuthButton>
      </template>
    </AdminProTable>

    <AdminDrawerForm
      v-model:open="detailOpen"
      title="日志详情"
      :view-mode="true"
      :loading="detailLoading"
      cancel-text="关闭"
    >
      <div class="grid gap-4 text-sm">
        <section class="rounded-lg border bg-card/80 p-4">
          <div class="grid gap-2 md:grid-cols-2">
            <div><span class="text-muted-foreground">TraceId：</span>{{ formatEmpty(detail?.traceId) }}</div>
            <div><span class="text-muted-foreground">用户：</span>{{ formatEmpty(detail?.username) }}</div>
            <div><span class="text-muted-foreground">路径：</span>{{ formatEmpty(detail?.path) }}</div>
            <div><span class="text-muted-foreground">方法：</span>{{ formatEmpty(detail?.method) }}</div>
            <div><span class="text-muted-foreground">状态码：</span>{{ formatEmpty(detail?.statusCode) }}</div>
            <div><span class="text-muted-foreground">耗时：</span>{{ formatEmpty(detail?.durationMs) }} ms</div>
            <div><span class="text-muted-foreground">IP：</span>{{ formatEmpty(detail?.ip) }}</div>
            <div><span class="text-muted-foreground">时间：</span>{{ formatDateTime(detail?.createdAt) }}</div>
          </div>
          <div class="mt-3"><span class="text-muted-foreground">UserAgent：</span>{{ formatEmpty(detail?.userAgent) }}</div>
          <div class="mt-3"><span class="text-muted-foreground">消息：</span>{{ formatEmpty(detail?.message) }}</div>
        </section>

        <section class="rounded-lg border bg-card/80 p-4">
          <h3 class="mb-2 text-sm font-semibold">请求数据</h3>
          <pre class="max-h-72 overflow-auto rounded-md bg-muted/60 p-3 text-xs leading-5">{{ stringify(detail?.request) }}</pre>
        </section>

        <section class="rounded-lg border bg-card/80 p-4">
          <h3 class="mb-2 text-sm font-semibold">响应数据</h3>
          <pre class="max-h-72 overflow-auto rounded-md bg-muted/60 p-3 text-xs leading-5">{{ stringify(detail?.response) }}</pre>
        </section>
      </div>
    </AdminDrawerForm>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { Eye } from "lucide-vue-next";
import { Badge, type BadgeVariants } from "@/components/ui/badge";
import { AdminDrawerForm, AdminProTable, AuthButton, type AdminColumn } from "@/shared/admin";
import { getLogDetail, getLogPage } from "../api/foundation";
import type { LogInfo } from "../api/types";
import { formatDateTime } from "@/shared/utils/date";

const detailOpen = ref(false);
const detailLoading = ref(false);
const detail = ref<LogInfo>();

const typeOptions = [
  { label: "登录", value: "LOGIN" },
  { label: "操作", value: "OPERATION" },
  { label: "系统", value: "SYSTEM" }
];

const columns: AdminColumn<LogInfo>[] = [
  { prop: "type", label: "类型", search: { type: "select", options: typeOptions, placeholder: "请选择类型" } },
  { prop: "username", label: "用户", search: { type: "input", placeholder: "请输入账号" } },
  { prop: "method", label: "方法" },
  { prop: "path", label: "路径", search: { type: "input", placeholder: "请输入路径" } },
  { prop: "statusCode", label: "状态码", align: "center", search: { type: "number", placeholder: "状态码" } },
  { prop: "durationMs", label: "耗时(ms)", align: "center" },
  { prop: "traceId", label: "TraceId" },
  { prop: "message", label: "消息" },
  { prop: "createdAt", label: "创建时间" },
  { prop: "operation", label: "操作", width: "110px", align: "center" }
];

function getLogTable(params: Record<string, unknown>) {
  return getLogPage(params);
}

async function openDetail(row: LogInfo) {
  detailOpen.value = true;
  detailLoading.value = true;
  try {
    detail.value = await getLogDetail(row.id);
  } finally {
    detailLoading.value = false;
  }
}

function statusVariant(statusCode?: number | null): BadgeVariants["variant"] {
  if (!statusCode) return "secondary";
  if (statusCode >= 500) return "destructive";
  if (statusCode >= 400) return "warning";
  return "success";
}

function formatEmpty(value: unknown) {
  return value === "" || value === null || value === undefined ? "-" : String(value);
}

function stringify(value: unknown) {
  if (value === undefined || value === null) return "-";
  return JSON.stringify(value, null, 2);
}
</script>
