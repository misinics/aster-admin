<template>
  <div class="space-y-1.5">
    <div
      class="group relative flex cursor-pointer items-center justify-center overflow-hidden border border-dashed border-border bg-card/70 text-muted-foreground shadow-[var(--shadow-xs)] transition-colors duration-150 hover:border-primary/45 hover:bg-accent/40"
      :class="selfDisabled && 'pointer-events-none cursor-not-allowed opacity-60'"
      :style="boxStyle"
      @click="chooseFile"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="handleDrop"
    >
      <video v-if="videoUrl" :src="videoUrl" class="h-full w-full object-contain" controls muted />
      <div v-else class="flex flex-col items-center justify-center gap-2 text-xs">
        <slot name="empty">
          <Video class="size-7" />
        </slot>
      </div>

      <div
        v-if="videoUrl"
        class="absolute inset-0 flex items-center justify-center gap-3 bg-foreground/62 text-primary-foreground opacity-0 transition-opacity duration-150 group-hover:opacity-100"
        @click.stop
      >
        <button v-if="!selfDisabled" class="upload-action" type="button" @click="chooseFile">
          <Pencil class="size-4" />
          <span>编辑</span>
        </button>
        <button class="upload-action" type="button" @click="previewOpen = true">
          <ZoomIn class="size-4" />
          <span>查看</span>
        </button>
        <button v-if="!selfDisabled" class="upload-action" type="button" @click="deleteVideo">
          <Trash2 class="size-4" />
          <span>删除</span>
        </button>
      </div>

      <div v-if="uploading" class="absolute inset-0 grid place-items-center bg-card/78 text-xs text-muted-foreground">
        上传中...
      </div>
    </div>
    <div class="text-center text-xs text-muted-foreground">
      <slot name="tip" />
    </div>

    <input
      ref="inputRef"
      class="hidden"
      type="file"
      :accept="fileType.join(',')"
      :disabled="selfDisabled"
      @change="handleInputChange"
    />

    <Dialog v-model:open="previewOpen">
      <DialogContent
        class="max-h-[92dvh] max-w-[min(94vw,1000px)] overflow-hidden border-0 bg-zinc-950 p-3 sm:max-w-[min(94vw,1000px)]"
      >
        <video :src="videoUrl" class="max-h-[calc(92dvh-1.5rem)] w-full rounded-md" controls />
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Pencil, Trash2, Video, ZoomIn } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { uploadFile } from "@/shared/api/upload";
import type { UploadApi } from "./types";
import { uploadToServer, validateUploadFile } from "./utils";

const props = withDefaults(
  defineProps<{
    videoUrl?: string;
    api?: UploadApi;
    drag?: boolean;
    disabled?: boolean;
    fileSize?: number;
    fileType?: string[];
    height?: string;
    width?: string;
    borderRadius?: string;
  }>(),
  {
    videoUrl: "",
    api: uploadFile,
    drag: true,
    disabled: false,
    fileSize: 200,
    fileType: () => ["video/mp4", "video/quicktime", ".mp4", ".mov"],
    height: "150px",
    width: "150px",
    borderRadius: "8px"
  }
);

const emit = defineEmits<{
  "update:videoUrl": [value: string];
}>();

const inputRef = ref<HTMLInputElement>();
const uploading = ref(false);
const previewOpen = ref(false);
const dragOver = ref(false);
const selfDisabled = computed(() => props.disabled || uploading.value);
const boxStyle = computed(() => ({
  width: props.width,
  height: props.height,
  borderRadius: props.borderRadius
}));

function chooseFile() {
  if (selfDisabled.value) return;
  inputRef.value?.click();
}

async function uploadVideo(file?: File) {
  if (!file || !validateUploadFile(file, props.fileType, props.fileSize, "视频")) return;

  uploading.value = true;
  try {
    const url = await uploadToServer(file, props.api);
    emit("update:videoUrl", url);
    toast.success("视频上传成功！");
  } catch {
    toast.error("视频上传失败，请您重新上传！");
  } finally {
    uploading.value = false;
  }
}

function handleInputChange(event: Event) {
  const input = event.target as HTMLInputElement;
  void uploadVideo(input.files?.[0]);
  input.value = "";
}

function handleDrop(event: DragEvent) {
  dragOver.value = false;
  if (!props.drag || selfDisabled.value) return;
  void uploadVideo(event.dataTransfer?.files?.[0]);
}

function deleteVideo() {
  emit("update:videoUrl", "");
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
