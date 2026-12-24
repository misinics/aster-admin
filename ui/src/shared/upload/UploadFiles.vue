<template>
  <div class="space-y-2">
    <button
      type="button"
      class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[var(--radius)] border border-dashed border-border bg-card/70 px-4 py-5 text-sm text-muted-foreground shadow-[var(--shadow-xs)] transition-colors duration-150 hover:border-primary/45 hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-60"
      :disabled="selfDisabled"
      @click="inputRef?.click()"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="handleDrop"
    >
      <slot name="trigger">
        <Upload class="size-4" />
        点击上传
      </slot>
    </button>
    <div v-if="tips" class="text-xs text-muted-foreground">{{ tips }}</div>

    <div v-if="innerFileList.length" class="space-y-2">
      <div
        v-for="file in innerFileList"
        :key="`${file.name}-${file.url}`"
        class="flex items-center gap-2 rounded-[var(--radius)] border bg-card/70 px-3 py-2 text-sm shadow-[var(--shadow-xs)]"
      >
        <FileText class="size-4 shrink-0 text-primary" />
        <a v-if="file.url" :href="file.url" target="_blank" class="min-w-0 flex-1 truncate hover:text-primary">
          {{ file.name }}
        </a>
        <span v-else class="min-w-0 flex-1 truncate">{{ file.name }}</span>
        <button v-if="!selfDisabled" type="button" class="text-muted-foreground hover:text-destructive" @click="remove(file)">
          <X class="size-4" />
        </button>
      </div>
    </div>

    <input
      ref="inputRef"
      class="hidden"
      type="file"
      multiple
      :accept="fileType.join(',')"
      :disabled="selfDisabled"
      @change="handleInputChange"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { FileText, Upload, X } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { uploadFile } from "@/shared/api/upload";
import type { UploadApi, UploadUserFile } from "./types";
import { fileToUploadItem, normalizeUploadList, uploadToServer, validateUploadFile } from "./utils";

const props = withDefaults(
  defineProps<{
    fileList?: UploadUserFile[] | string[];
    api?: UploadApi;
    drag?: boolean;
    disabled?: boolean;
    limit?: number;
    fileSize?: number;
    fileType?: string[];
    tips?: string;
  }>(),
  {
    fileList: () => [],
    api: uploadFile,
    drag: true,
    disabled: false,
    limit: 10,
    fileSize: 50,
    tips: "",
    fileType: () => [
      ".pdf",
      ".zip",
      "application/pdf",
      "application/zip",
      "application/x-compressed",
      "application/x-tar",
      "application/x-zip-compressed"
    ]
  }
);

const emit = defineEmits<{
  "update:fileList": [value: UploadUserFile[]];
}>();

const inputRef = ref<HTMLInputElement>();
const innerFileList = ref<UploadUserFile[]>([]);
const uploading = ref(false);
const dragOver = ref(false);
const selfDisabled = computed(() => props.disabled || uploading.value);

watch(
  () => props.fileList,
  value => {
    innerFileList.value = normalizeUploadList(value);
  },
  { immediate: true }
);

async function uploadFiles(files: File[]) {
  const availableCount = props.limit - innerFileList.value.length;
  if (files.length > availableCount) {
    toast.warning(`当前最多只能上传 ${props.limit} 份文件，请移除后上传！`);
  }

  const nextFiles = files.slice(0, availableCount);
  if (!nextFiles.length) return;

  uploading.value = true;
  try {
    for (const file of nextFiles) {
      if (!validateUploadFile(file, props.fileType, props.fileSize, "文件")) continue;
      const url = await uploadToServer(file, props.api);
      innerFileList.value = [...innerFileList.value, fileToUploadItem(file, url)];
    }
    emit("update:fileList", innerFileList.value);
    toast.success("文件上传成功！");
  } catch {
    toast.error("文件上传失败，请您重新上传！");
  } finally {
    uploading.value = false;
  }
}

function handleInputChange(event: Event) {
  const input = event.target as HTMLInputElement;
  void uploadFiles(Array.from(input.files ?? []));
  input.value = "";
}

function handleDrop(event: DragEvent) {
  dragOver.value = false;
  if (!props.drag || selfDisabled.value) return;
  void uploadFiles(Array.from(event.dataTransfer?.files ?? []));
}

function remove(file: UploadUserFile) {
  innerFileList.value = innerFileList.value.filter(item => item.url !== file.url || item.name !== file.name);
  emit("update:fileList", innerFileList.value);
}
</script>
