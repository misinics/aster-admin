<template>
  <AdminProTable
    ref="tableRef"
    title="文件列表"
    :columns="columns"
    :request-api="getFilePage"
    table-min-width="980px"
  >
    <template #tableHeader>
      <AuthButton action="upload" variant="outline" :disabled="uploading" @click="fileInputRef?.click()">
        <Upload class="size-4" />
        上传文件
      </AuthButton>
      <input ref="fileInputRef" class="hidden" type="file" @change="handleUpload">
    </template>
    <template #publicUrl="{ row }">
      <a v-if="row.publicUrl" class="text-primary hover:underline" :href="row.publicUrl" target="_blank" rel="noreferrer">
        {{ row.publicUrl }}
      </a>
      <span v-else>-</span>
    </template>
  </AdminProTable>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { toast } from "vue-sonner";
import { Upload } from "lucide-vue-next";
import { AdminProTable, AuthButton, type AdminColumn } from "@/shared/admin";
import { getFilePage, uploadSystemFile } from "../api/foundation";
import type { FileInfo } from "../api/types";

type TableExpose = {
  getTableList: () => Promise<void>;
};

const tableRef = ref<TableExpose>();
const fileInputRef = ref<HTMLInputElement>();
const uploading = ref(false);

const columns: AdminColumn<FileInfo>[] = [
  { prop: "name", label: "文件名" },
  { prop: "mimeType", label: "类型" },
  { prop: "size", label: "大小" },
  { prop: "publicUrl", label: "访问地址" },
  { prop: "createdAt", label: "上传时间" }
];

async function handleUpload(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  uploading.value = true;
  try {
    const data = new FormData();
    data.append("file", file);
    await uploadSystemFile(data);
    toast.success("上传成功");
    await tableRef.value?.getTableList();
  } finally {
    uploading.value = false;
    input.value = "";
  }
}
</script>
