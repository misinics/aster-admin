<template>
  <AdminDrawerForm
    :open="open"
    :title="title"
    :description="description"
    :loading="loading"
    :view-mode="viewMode"
    :submit-text="submitText"
    :cancel-text="cancelText"
    @update:open="value => emit('update:open', value)"
    @cancel="emit('update:open', false)"
    @submit="handleSubmit"
  >
    <AdminConfigForm
      ref="formRef"
      :model-value="modelValue"
      :fields="fields"
      :disabled="viewMode || loading"
      :columns="columns"
      @update:model-value="value => emit('update:modelValue', value)"
    >
      <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
        <slot :name="slotName" v-bind="slotProps" />
      </template>
    </AdminConfigForm>
  </AdminDrawerForm>
</template>

<script setup lang="ts" generic="TModel extends object = AdminFormModel">
import { ref } from "vue";
import AdminConfigForm from "./AdminConfigForm.vue";
import AdminDrawerForm from "./AdminDrawerForm.vue";
import type { AdminFormField, AdminFormModel } from "./types";

interface AdminConfigFormExpose {
  validate: () => Promise<boolean>;
  clearValidate: () => void;
}

const props = withDefaults(
  defineProps<{
    open: boolean;
    title: string;
    modelValue: TModel;
    fields: AdminFormField<TModel>[];
    description?: string;
    loading?: boolean;
    viewMode?: boolean;
    submitText?: string;
    cancelText?: string;
    columns?: 1 | 2;
  }>(),
  {
    description: "",
    loading: false,
    viewMode: false,
    submitText: "保存",
    cancelText: "关闭",
    columns: 2
  }
);

const emit = defineEmits<{
  "update:open": [boolean];
  "update:modelValue": [TModel];
  submit: [TModel];
}>();

const formRef = ref<AdminConfigFormExpose>();

async function handleSubmit() {
  const valid = await formRef.value?.validate();
  if (!valid) return;
  emit("submit", props.modelValue);
}

defineExpose({
  validate: () => formRef.value?.validate(),
  clearValidate: () => formRef.value?.clearValidate()
});
</script>
