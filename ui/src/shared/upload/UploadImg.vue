<template>
  <div class="space-y-1.5">
    <div
      class="group relative flex cursor-pointer items-center justify-center overflow-hidden border border-dashed border-border bg-card/70 text-muted-foreground shadow-[var(--shadow-xs)] transition-colors duration-150 hover:border-primary/45 hover:bg-accent/40"
      :class="disabledClass"
      :style="boxStyle"
      @click="chooseFile"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="handleDrop"
    >
      <img v-if="imageUrl" :src="imageUrl" class="h-full w-full" :style="imageStyle" alt="上传图片" />
      <div v-else class="flex flex-col items-center justify-center gap-2 text-xs">
        <slot name="empty">
          <ImagePlus class="size-7" />
        </slot>
      </div>

      <div
        v-if="imageUrl"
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
        <button v-if="!selfDisabled" class="upload-action" type="button" @click="deleteImg">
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
        <img :src="imageUrl" class="max-h-[calc(92dvh-1.5rem)] w-full rounded-md object-contain" alt="图片预览" />
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { ImagePlus, Pencil, Trash2, ZoomIn } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { uploadFile } from "@/shared/api/upload";
import type { ImageMimeType, UploadApi } from "./types";
import { uploadToServer, validateUploadFile } from "./utils";

const props = withDefaults(
  defineProps<{
    imageUrl?: string;
    api?: UploadApi;
    drag?: boolean;
    disabled?: boolean;
    fileSize?: number;
    fileType?: ImageMimeType[];
    height?: string;
    width?: string;
    borderRadius?: string;
    objectFit?: "contain" | "cover";
  }>(),
  {
    imageUrl: "",
    api: uploadFile,
    drag: true,
    disabled: false,
    fileSize: 5,
    fileType: () => ["image/jpeg", "image/png", "image/gif"],
    height: "150px",
    width: "150px",
    borderRadius: "8px",
    objectFit: "contain"
  }
);

const emit = defineEmits<{
  "update:imageUrl": [value: string];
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
const imageStyle = computed(() => ({ objectFit: props.objectFit }));
const disabledClass = computed(() =>
  cn(
    selfDisabled.value && "pointer-events-none cursor-not-allowed opacity-60",
    props.drag && dragOver.value && "border-primary bg-primary/10"
  )
);

function chooseFile() {
  if (selfDisabled.value) return;
  inputRef.value?.click();
}

async function uploadImg(file?: File) {
  if (!file || !validateUploadFile(file, props.fileType, props.fileSize, "图片")) return;

  uploading.value = true;
  try {
    const url = await uploadToServer(file, props.api);
    emit("update:imageUrl", url);
    toast.success("图片上传成功！");
  } catch {
    toast.error("图片上传失败，请您重新上传！");
  } finally {
    uploading.value = false;
  }
}

function handleInputChange(event: Event) {
  const input = event.target as HTMLInputElement;
  void uploadImg(input.files?.[0]);
  input.value = "";
}

function handleDrop(event: DragEvent) {
  dragOver.value = false;
  if (!props.drag || selfDisabled.value) return;
  void uploadImg(event.dataTransfer?.files?.[0]);
}

function deleteImg() {
  emit("update:imageUrl", "");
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
