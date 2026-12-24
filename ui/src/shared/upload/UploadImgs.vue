<template>
  <div class="space-y-2">
    <div class="flex flex-wrap gap-2">
      <div
        v-for="file in innerFileList"
        :key="`${file.name}-${file.url}`"
        class="group relative overflow-hidden border bg-card shadow-[var(--shadow-xs)]"
        :style="boxStyle"
      >
        <img :src="file.url" class="h-full w-full object-contain" alt="上传图片" />
        <div
          class="absolute inset-0 flex items-center justify-center gap-3 bg-foreground/62 text-primary-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        >
          <button class="upload-action" type="button" @click="preview(file.url || '')">
            <ZoomIn class="size-4" />
            <span>查看</span>
          </button>
          <button v-if="!selfDisabled" class="upload-action" type="button" @click="remove(file)">
            <Trash2 class="size-4" />
            <span>删除</span>
          </button>
        </div>
      </div>

      <button
        v-if="innerFileList.length < limit"
        type="button"
        class="flex cursor-pointer items-center justify-center border border-dashed border-border bg-card/70 text-muted-foreground shadow-[var(--shadow-xs)] transition-colors duration-150 hover:border-primary/45 hover:bg-accent/40 disabled:cursor-not-allowed disabled:opacity-60"
        :style="boxStyle"
        :disabled="selfDisabled"
        @click="inputRef?.click()"
        @dragover.prevent="dragOver = true"
        @dragleave.prevent="dragOver = false"
        @drop.prevent="handleDrop"
      >
        <slot name="empty">
          <ImagePlus class="size-7" />
        </slot>
      </button>
    </div>
    <div class="text-xs text-muted-foreground">
      <slot name="tip" />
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

    <Dialog :open="Boolean(previewUrl)" @update:open="value => !value && (previewUrl = '')">
      <DialogContent
        class="max-h-[92dvh] max-w-[min(94vw,1000px)] overflow-hidden border-0 bg-zinc-950 p-3 sm:max-w-[min(94vw,1000px)]"
      >
        <img :src="previewUrl" class="max-h-[calc(92dvh-1.5rem)] w-full rounded-md object-contain" alt="图片预览" />
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ImagePlus, Trash2, ZoomIn } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { uploadFile } from "@/shared/api/upload";
import type { ImageMimeType, UploadApi, UploadUserFile } from "./types";
import { fileToUploadItem, normalizeUploadList, uploadToServer, validateUploadFile } from "./utils";

const props = withDefaults(
  defineProps<{
    fileList?: UploadUserFile[] | string[];
    api?: UploadApi;
    drag?: boolean;
    disabled?: boolean;
    limit?: number;
    fileSize?: number;
    fileType?: ImageMimeType[];
    height?: string;
    width?: string;
    borderRadius?: string;
  }>(),
  {
    fileList: () => [],
    api: uploadFile,
    drag: true,
    disabled: false,
    limit: 50,
    fileSize: 5,
    fileType: () => ["image/jpeg", "image/png", "image/gif"],
    height: "150px",
    width: "150px",
    borderRadius: "8px"
  }
);

const emit = defineEmits<{
  "update:fileList": [value: UploadUserFile[]];
}>();

const inputRef = ref<HTMLInputElement>();
const innerFileList = ref<UploadUserFile[]>([]);
const uploading = ref(false);
const dragOver = ref(false);
const previewUrl = ref("");
const selfDisabled = computed(() => props.disabled || uploading.value);
const boxStyle = computed(() => ({
  width: props.width,
  height: props.height,
  borderRadius: props.borderRadius
}));

watch(
  () => props.fileList,
  value => {
    innerFileList.value = normalizeUploadList(value);
  },
  { immediate: true }
);

async function uploadImgs(files: File[]) {
  const availableCount = props.limit - innerFileList.value.length;
  if (files.length > availableCount) {
    toast.warning(`当前最多只能上传 ${props.limit} 张图片，请移除后上传！`);
  }

  const nextFiles = files.slice(0, availableCount);
  if (!nextFiles.length) return;

  uploading.value = true;
  try {
    for (const file of nextFiles) {
      if (!validateUploadFile(file, props.fileType, props.fileSize, "图片")) continue;
      const url = await uploadToServer(file, props.api);
      innerFileList.value = [...innerFileList.value, fileToUploadItem(file, url)];
    }
    emit("update:fileList", innerFileList.value);
    toast.success("图片上传成功！");
  } catch {
    toast.error("图片上传失败，请您重新上传！");
  } finally {
    uploading.value = false;
  }
}

function handleInputChange(event: Event) {
  const input = event.target as HTMLInputElement;
  void uploadImgs(Array.from(input.files ?? []));
  input.value = "";
}

function handleDrop(event: DragEvent) {
  dragOver.value = false;
  if (!props.drag || selfDisabled.value) return;
  void uploadImgs(Array.from(event.dataTransfer?.files ?? []));
}

function remove(file: UploadUserFile) {
  innerFileList.value = innerFileList.value.filter(item => item.url !== file.url || item.name !== file.name);
  emit("update:fileList", innerFileList.value);
}

function preview(url: string) {
  previewUrl.value = url;
}
</script>

<style scoped>
.upload-action {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  font-size: 12px;
}
</style>
