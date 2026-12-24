<template>
  <div class="space-y-3">
    <section class="rounded-lg border bg-card shadow-xs">
      <div class="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0">
          <h2 class="truncate text-base font-semibold text-foreground">账号安全策略</h2>
          <p class="mt-0.5 text-xs text-muted-foreground">密码复杂度、登录失败锁定与失败统计窗口</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" :disabled="loading || saving" @click="load">
            <RefreshCw :class="['size-4', loading && 'animate-spin']" />
            刷新
          </Button>
          <AuthButton action="update" :disabled="loading || saving" @click="save">
            <Save class="size-4" />
            保存
          </AuthButton>
        </div>
      </div>

      <div class="p-4">
        <AdminConfigForm
          ref="formRef"
          v-model="form"
          :fields="fields"
          :disabled="loading || saving"
          :columns="2"
        >
          <template #field-passwordRequireUppercase="{ value, update, disabled }">
            <PolicyCheckbox :model-value="Boolean(value)" :disabled="disabled" @update:model-value="update" />
          </template>
          <template #field-passwordRequireLowercase="{ value, update, disabled }">
            <PolicyCheckbox :model-value="Boolean(value)" :disabled="disabled" @update:model-value="update" />
          </template>
          <template #field-passwordRequireNumber="{ value, update, disabled }">
            <PolicyCheckbox :model-value="Boolean(value)" :disabled="disabled" @update:model-value="update" />
          </template>
          <template #field-passwordRequireSymbol="{ value, update, disabled }">
            <PolicyCheckbox :model-value="Boolean(value)" :disabled="disabled" @update:model-value="update" />
          </template>
        </AdminConfigForm>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref } from "vue";
import { RefreshCw, Save } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AdminConfigForm, AuthButton, type AdminFormField } from "@/shared/admin";
import { getAccountSecurityPolicy, updateAccountSecurityPolicy } from "../api/foundation";
import type { AccountSecurityPolicy } from "../api/types";

interface FormExpose {
  validate: () => Promise<boolean>;
}

const DEFAULT_POLICY: AccountSecurityPolicy = {
  passwordMinLength: 8,
  passwordRequireUppercase: true,
  passwordRequireLowercase: true,
  passwordRequireNumber: true,
  passwordRequireSymbol: false,
  loginMaxFailures: 5,
  loginLockMinutes: 10,
  failureWindowMinutes: 15
};

const PolicyCheckbox = defineComponent({
  props: {
    modelValue: {
      type: Boolean,
      required: true
    },
    disabled: {
      type: Boolean,
      default: false
    }
  },
  emits: {
    "update:modelValue": (_value: boolean) => true
  },
  setup(props, { emit }) {
    return () =>
      h("label", { class: "inline-flex h-9 items-center gap-2 text-sm text-foreground" }, [
        h(Checkbox, {
          modelValue: props.modelValue,
          disabled: props.disabled,
          "onUpdate:modelValue": (value: boolean | "indeterminate") => emit("update:modelValue", Boolean(value))
        }),
        h("span", props.modelValue ? "已开启" : "已关闭")
      ]);
  }
});

const formRef = ref<FormExpose>();
const loading = ref(false);
const saving = ref(false);
const form = ref<AccountSecurityPolicy>({ ...DEFAULT_POLICY });

const fields = computed<AdminFormField<AccountSecurityPolicy>[]>(() => [
  {
    prop: "passwordMinLength",
    label: "密码最小长度",
    type: "number",
    required: true,
    description: "范围 8-128",
    rules: [
      {
        validator: value => inRange(value, 8, 128) || "密码最小长度需在 8-128 之间"
      }
    ]
  },
  {
    prop: "loginMaxFailures",
    label: "失败锁定次数",
    type: "number",
    required: true,
    description: "连续失败达到该次数后锁定账号",
    rules: [
      {
        validator: value => inRange(value, 1, 20) || "失败锁定次数需在 1-20 之间"
      }
    ]
  },
  {
    prop: "loginLockMinutes",
    label: "锁定时长",
    type: "number",
    required: true,
    description: "单位分钟，范围 1-1440",
    rules: [
      {
        validator: value => inRange(value, 1, 1440) || "锁定时长需在 1-1440 分钟之间"
      }
    ]
  },
  {
    prop: "failureWindowMinutes",
    label: "失败统计窗口",
    type: "number",
    required: true,
    description: "单位分钟，超出窗口后失败次数重新计算",
    rules: [
      {
        validator: value => inRange(value, 1, 1440) || "失败统计窗口需在 1-1440 分钟之间"
      }
    ]
  },
  {
    prop: "passwordRequireUppercase",
    label: "必须包含大写字母",
    type: "custom"
  },
  {
    prop: "passwordRequireLowercase",
    label: "必须包含小写字母",
    type: "custom"
  },
  {
    prop: "passwordRequireNumber",
    label: "必须包含数字",
    type: "custom"
  },
  {
    prop: "passwordRequireSymbol",
    label: "必须包含符号",
    type: "custom"
  }
]);

onMounted(() => {
  void load();
});

async function load() {
  loading.value = true;
  try {
    form.value = {
      ...DEFAULT_POLICY,
      ...(await getAccountSecurityPolicy())
    };
  } finally {
    loading.value = false;
  }
}

async function save() {
  const valid = await formRef.value?.validate();
  if (!valid) return;

  saving.value = true;
  try {
    form.value = await updateAccountSecurityPolicy(form.value);
    toast.success("账号安全策略已保存");
  } finally {
    saving.value = false;
  }
}

function inRange(value: unknown, min: number, max: number) {
  const numberValue = Number(value);
  return Number.isInteger(numberValue) && numberValue >= min && numberValue <= max;
}
</script>
