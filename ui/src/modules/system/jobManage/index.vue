<template>
  <div class="space-y-3">
    <AdminProTable
      ref="tableRef"
      title="任务调度"
      :columns="columns"
      :request-api="getJobPage"
      table-min-width="1120px"
    >
      <template #tableHeader>
        <AuthButton action="create" @click="openCreate">
          <Plus class="size-4" />
          创建任务
        </AuthButton>
      </template>
      <template #status="{ row }">
        <Badge :variant="statusVariant(row.status)">{{ row.status }}</Badge>
      </template>
      <template #payload="{ row }">
        <span class="inline-block max-w-[260px] truncate">{{ stringify(row.payload) }}</span>
      </template>
    </AdminProTable>

    <AdminDrawerProForm
      v-model:open="drawerOpen"
      v-model="drawerForm"
      title="创建一次性任务"
      :fields="fields"
      :loading="drawerLoading"
      :columns="1"
      @submit="submitJob"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue-sonner";
import { Plus } from "lucide-vue-next";
import { Badge, type BadgeVariants } from "@/components/ui/badge";
import {
  AdminDrawerProForm,
  AdminProTable,
  AuthButton,
  type AdminColumn,
  type AdminFormField
} from "@/shared/admin";
import { createJob, getJobPage } from "../api/foundation";
import type { JobInfo, JobStatus } from "../api/types";

type TableExpose = {
  getTableList: () => Promise<void>;
};

interface JobForm {
  name: string;
  payload: string;
  delayMs: number | "";
}

const tableRef = ref<TableExpose>();
const drawerOpen = ref(false);
const drawerLoading = ref(false);
const drawerForm = ref<JobForm>({
  name: "",
  payload: "{}",
  delayMs: 0
});

const columns: AdminColumn<JobInfo>[] = [
  { prop: "name", label: "任务名称", search: { type: "input", placeholder: "请输入任务名称" } },
  { prop: "queue", label: "队列" },
  { prop: "status", label: "状态" },
  { prop: "attempts", label: "尝试次数", align: "center" },
  { prop: "payload", label: "Payload" },
  { prop: "lastError", label: "错误信息" },
  { prop: "runAt", label: "计划时间" },
  { prop: "finishedAt", label: "完成时间" },
  { prop: "createdAt", label: "创建时间" }
];

const fields = computed<AdminFormField<JobForm>[]>(() => [
  {
    prop: "name",
    label: "任务名称",
    required: true,
    requiredMessage: "任务名称不能为空"
  },
  {
    prop: "payload",
    label: "Payload JSON",
    type: "textarea",
    required: true,
    requiredMessage: "Payload 不能为空",
    rules: [
      {
        validator: value => parsePayload(String(value || "")) !== null || "请输入合法 JSON 对象"
      }
    ]
  },
  {
    prop: "delayMs",
    label: "延迟毫秒",
    type: "number",
    rules: [
      {
        validator: value => Number(value || 0) >= 0 || "延迟时间不能小于 0"
      }
    ]
  }
]);

function openCreate() {
  drawerForm.value = {
    name: "",
    payload: "{}",
    delayMs: 0
  };
  drawerOpen.value = true;
}

async function submitJob(form: JobForm) {
  const payload = parsePayload(form.payload);
  if (!payload) return;

  drawerLoading.value = true;
  try {
    await createJob({
      name: form.name.trim(),
      payload,
      delayMs: Number(form.delayMs || 0)
    });
    toast.success("任务已创建");
    drawerOpen.value = false;
    await tableRef.value?.getTableList();
  } finally {
    drawerLoading.value = false;
  }
}

function parsePayload(value: string) {
  try {
    const parsed = JSON.parse(value) as unknown;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function stringify(value: unknown) {
  return JSON.stringify(value);
}

function statusVariant(status: JobStatus): BadgeVariants["variant"] {
  if (status === "COMPLETED") return "success";
  if (status === "FAILED") return "destructive";
  if (status === "ACTIVE") return "info";
  return "secondary";
}
</script>
