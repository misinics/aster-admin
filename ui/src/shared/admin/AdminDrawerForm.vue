<template>
  <Sheet :open="open" @update:open="value => emit('update:open', value)">
    <SheetContent side="right" class="flex w-[min(720px,calc(100vw-24px))] max-w-none flex-col gap-0 p-0 sm:max-w-none">
      <SheetHeader class="border-b px-5 py-4">
        <SheetTitle>{{ title }}</SheetTitle>
        <SheetDescription v-if="description">{{ description }}</SheetDescription>
      </SheetHeader>

      <div class="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div v-if="initialLoading" class="space-y-5" role="status" aria-label="正在加载详情">
          <div class="grid gap-4 sm:grid-cols-2">
            <Skeleton v-for="index in 8" :key="index" class="h-14 w-full rounded-lg" />
          </div>
          <Skeleton class="h-24 w-full rounded-lg" />
        </div>
        <slot v-else />
      </div>

      <SheetFooter class="border-t px-5 py-4">
        <Button type="button" variant="outline" :disabled="loading" @click="emit('cancel')">
          {{ cancelText }}
        </Button>
        <Button v-if="!viewMode" type="button" :disabled="loading" @click="emit('submit')">
          <Loader2 v-if="loading" class="size-4 animate-spin" />
          {{ submitText }}
        </Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Loader2 } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle
} from "@/components/ui/sheet";

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    description?: string;
    loading?: boolean;
    viewMode?: boolean;
    submitText?: string;
    cancelText?: string;
  }>(),
  {
    description: "",
    loading: false,
    viewMode: false,
    submitText: "保存",
    cancelText: "关闭"
  }
);

const hasDisplayedContent = ref(false);
const initialLoading = computed(() => props.open && props.loading && !hasDisplayedContent.value);

watch(
  () => props.open,
  open => {
    if (!open) hasDisplayedContent.value = false;
  }
);

watch(
  () => [props.open, props.loading] as const,
  ([open, loading]) => {
    if (open && !loading) hasDisplayedContent.value = true;
  },
  { immediate: true }
);

const emit = defineEmits<{
  "update:open": [boolean];
  submit: [];
  cancel: [];
}>();
</script>
