<template>
  <div :class="cn('grid gap-4', columns === 1 ? 'grid-cols-1' : 'md:grid-cols-2')">
    <div
      v-for="field in visibleFields"
      :key="field.prop"
      :class="cn('space-y-1.5', field.span === 2 && columns !== 1 && 'md:col-span-2')"
    >
      <div class="flex items-center gap-1.5">
        <label class="text-xs font-medium text-muted-foreground">
          {{ field.label }}
        </label>
        <span v-if="isRequired(field)" class="text-xs font-semibold text-destructive">*</span>
      </div>

      <slot
        v-if="$slots[fieldSlotName(field)]"
        :name="fieldSlotName(field)"
        :field="field"
        :value="fieldValue(field)"
        :disabled="fieldDisabled(field)"
        :update="(value: unknown) => updateField(field, value)"
      />

      <component
        :is="field.component"
        v-else-if="field.type === 'custom' && field.component"
        :model-value="fieldValue(field)"
        :disabled="fieldDisabled(field)"
        v-bind="componentProps(field)"
        @update:model-value="(value: unknown) => updateField(field, value)"
      />

      <AdminCheckboxGroup
        v-else-if="field.type === 'checkbox-group'"
        :model-value="checkboxValue(field)"
        :options="field.options || []"
        :disabled="fieldDisabled(field)"
        @update:model-value="value => updateField(field, value)"
      />

      <Select
        v-else-if="field.type === 'select'"
        :model-value="selectValue(field)"
        :disabled="fieldDisabled(field)"
        @update:model-value="value => updateField(field, optionValue(field, value))"
      >
        <SelectTrigger>
          <SelectValue :placeholder="field.placeholder || `请选择${field.label}`" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="option in field.options || []"
            :key="String(option.value)"
            :value="String(option.value)"
            :disabled="option.disabled"
          >
            {{ option.label }}
          </SelectItem>
        </SelectContent>
      </Select>

      <Textarea
        v-else-if="field.type === 'textarea'"
        :model-value="textValue(field)"
        :disabled="fieldDisabled(field)"
        :placeholder="field.placeholder || `请输入${field.label}`"
        @update:model-value="value => updateField(field, value)"
      />

      <div v-else-if="field.type === 'password'" class="relative">
        <Input
          :model-value="textValue(field)"
          :type="passwordVisible[field.prop] ? 'text' : 'password'"
          :disabled="fieldDisabled(field)"
          :placeholder="field.placeholder || `请输入${field.label}`"
          class="pr-10"
          @update:model-value="value => updateField(field, value)"
        />
        <button
          type="button"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          :disabled="fieldDisabled(field)"
          :aria-label="passwordVisible[field.prop] ? '隐藏密码' : '显示密码'"
          @click="togglePassword(field.prop)"
        >
          <EyeOff v-if="passwordVisible[field.prop]" class="size-4" />
          <Eye v-else class="size-4" />
        </button>
      </div>

      <Input
        v-else
        :model-value="textValue(field)"
        :type="inputType(field)"
        :disabled="fieldDisabled(field)"
        :placeholder="field.placeholder || `请输入${field.label}`"
        @update:model-value="value => updateField(field, value)"
      />

      <p v-if="field.description && !errors[field.prop]" class="text-xs leading-5 text-muted-foreground">
        {{ field.description }}
      </p>
      <p v-if="errors[field.prop]" class="text-xs leading-5 text-destructive">
        {{ errors[field.prop] }}
      </p>
    </div>
  </div>
</template>

<script setup lang="ts" generic="TModel extends object = AdminFormModel">
import { computed, ref, watch } from "vue";
import { Eye, EyeOff } from "lucide-vue-next";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import AdminCheckboxGroup from "./AdminCheckboxGroup.vue";
import type { AdminFormField, AdminFormModel } from "./types";

const props = withDefaults(
  defineProps<{
    modelValue: TModel;
    fields: AdminFormField<TModel>[];
    disabled?: boolean;
    columns?: 1 | 2;
  }>(),
  {
    disabled: false,
    columns: 2
  }
);

const emit = defineEmits<{
  "update:modelValue": [TModel];
}>();

const errors = ref<Record<string, string>>({});
const passwordVisible = ref<Record<string, boolean>>({});
const visibleFields = computed(() => props.fields.filter(field => visible(field)));

watch(
  () => props.modelValue,
  () => {
    errors.value = {};
  }
);

function visible(field: AdminFormField<TModel>) {
  if (typeof field.visible === "function") return field.visible(props.modelValue);
  return field.visible !== false;
}

function fieldDisabled(field: AdminFormField<TModel>) {
  if (props.disabled) return true;
  if (typeof field.disabled === "function") return field.disabled(props.modelValue);
  return Boolean(field.disabled);
}

function isRequired(field: AdminFormField<TModel>) {
  if (typeof field.required === "function") return field.required(props.modelValue);
  return Boolean(field.required || field.rules?.some(rule => rule.required));
}

function fieldValue(field: AdminFormField<TModel>) {
  return props.modelValue[field.prop];
}

function textValue(field: AdminFormField<TModel>) {
  const value = fieldValue(field);
  return typeof value === "string" || typeof value === "number" ? value : "";
}

function checkboxValue(field: AdminFormField<TModel>) {
  const value = fieldValue(field);
  return Array.isArray(value)
    ? value.filter((item): item is string | number => typeof item === "string" || typeof item === "number")
    : [];
}

function selectValue(field: AdminFormField<TModel>) {
  const value = fieldValue(field);
  if (typeof value === "boolean") return String(value);
  return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
}

function optionValue(field: AdminFormField<TModel>, value: unknown) {
  return field.options?.find(option => String(option.value) === String(value))?.value ?? value;
}

function inputType(field: AdminFormField<TModel>) {
  if (field.type === "number") return "number";
  if (field.type === "datetime-local") return "datetime-local";
  return "text";
}

function togglePassword(prop: string) {
  passwordVisible.value = {
    ...passwordVisible.value,
    [prop]: !passwordVisible.value[prop]
  };
}

function componentProps(field: AdminFormField<TModel>) {
  if (typeof field.componentProps === "function") return field.componentProps(props.modelValue);
  return field.componentProps ?? {};
}

function updateField(field: AdminFormField<TModel>, value: unknown) {
  const nextValue = field.transform ? field.transform(value, props.modelValue) : normalizeValue(field, value);
  errors.value = {
    ...errors.value,
    [field.prop]: ""
  };
  emit("update:modelValue", {
    ...props.modelValue,
    [field.prop]: nextValue
  } as TModel);
}

function normalizeValue(field: AdminFormField<TModel>, value: unknown) {
  if (field.type !== "number") return value;
  if (value === "" || value === null || value === undefined) return "";

  const numberValue = Number(value);
  return Number.isNaN(numberValue) ? value : numberValue;
}

function emptyValue(value: unknown) {
  if (Array.isArray(value)) return value.length === 0;
  return value === "" || value === null || value === undefined;
}

async function validateField(field: AdminFormField<TModel>) {
  if (!visible(field)) return true;

  const value = fieldValue(field);
  const rules = [
    ...(field.required
      ? [
          {
            required: field.required,
            message: field.requiredMessage || `${field.label}不能为空`
          }
        ]
      : []),
    ...(field.rules ?? [])
  ];

  for (const rule of rules) {
    const required = typeof rule.required === "function" ? rule.required(props.modelValue) : rule.required;

    if (required && emptyValue(value)) {
      setFieldError(field.prop, rule.message || `${field.label}不能为空`);
      return false;
    }

    if (rule.pattern && !emptyValue(value) && !rule.pattern.test(String(value))) {
      setFieldError(field.prop, rule.message || `${field.label}格式不正确`);
      return false;
    }

    if (rule.validator) {
      const result = await rule.validator(value, props.modelValue);
      if (result !== true) {
        setFieldError(field.prop, typeof result === "string" ? result : rule.message || `${field.label}校验失败`);
        return false;
      }
    }
  }

  setFieldError(field.prop, "");
  return true;
}

async function validate() {
  let valid = true;

  for (const field of visibleFields.value) {
    valid = (await validateField(field)) && valid;
  }

  return valid;
}

function clearValidate() {
  errors.value = {};
}

function setFieldError(prop: string, message: string) {
  errors.value = {
    ...errors.value,
    [prop]: message
  };
}

function fieldSlotName(field: AdminFormField<TModel>) {
  return `field-${field.prop}`;
}

defineExpose({
  validate,
  validateField,
  clearValidate,
  errors
});
</script>
