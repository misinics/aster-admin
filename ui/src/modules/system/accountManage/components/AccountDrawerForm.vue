<template>
  <AdminDrawerProForm
    :open="open"
    :title="drawerTitle"
    :description="drawerDescription"
    :fields="fields"
    :model-value="modelValue"
    :loading="loading"
    :view-mode="viewMode"
    @update:open="value => emit('update:open', value)"
    @update:model-value="value => emit('update:modelValue', value)"
    @submit="value => emit('submit', value)"
  >
    <template #field-avatar="{ value, update, disabled }">
      <div class="flex items-center gap-4 rounded-[var(--radius)] border bg-muted/20 p-3">
        <UploadImg
          :image-url="typeof value === 'string' ? value : ''"
          :disabled="disabled"
          width="88px"
          height="88px"
          border-radius="9999px"
          object-fit="cover"
          :file-size="5"
          @update:image-url="nextValue => update(nextValue)"
        >
          <template #empty>
            <div class="relative grid size-full place-items-center rounded-full bg-primary/10 text-primary">
              <span class="text-2xl font-semibold">{{ avatarFallback }}</span>
              <span class="absolute bottom-0 right-0 grid size-7 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-sm">
                <Camera class="size-3.5" />
              </span>
            </div>
          </template>
        </UploadImg>

        <div class="min-w-0 space-y-1">
          <p class="text-sm font-medium text-foreground">上传用户头像</p>
          <p class="text-xs leading-5 text-muted-foreground">
            点击头像选择图片，支持 JPG、PNG、GIF，文件不超过 5MB。
          </p>
          <p v-if="disabled" class="text-xs text-muted-foreground">当前状态不可修改头像</p>
        </div>
      </div>
    </template>
  </AdminDrawerProForm>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Camera } from "lucide-vue-next";
import { AdminDrawerProForm, type AdminFormField, type AdminOption } from "@/shared/admin";
import { UploadImg } from "@/shared/upload";
import type { AccountInfo, Gender, UserStatus } from "../../api/types";

type DrawerMode = "create" | "edit" | "view";

const props = withDefaults(
  defineProps<{
    open: boolean;
    mode: DrawerMode;
    modelValue: Partial<AccountInfo>;
    deptOptions: AdminOption[];
    roleOptions: AdminOption[];
    canEditProfile: boolean;
    canAssignRoles: boolean;
    loading?: boolean;
  }>(),
  {
    loading: false
  }
);

const emit = defineEmits<{
  "update:open": [boolean];
  "update:modelValue": [Partial<AccountInfo>];
  submit: [Partial<AccountInfo>];
}>();

const viewMode = computed(() => props.mode === "view");
const avatarFallback = computed(() => props.modelValue.nickname?.slice(0, 1) || props.modelValue.username?.slice(0, 1) || "管");
const drawerTitle = computed(() => {
  if (props.mode === "create") return "新增用户信息";
  if (props.mode === "edit") return "编辑用户信息";
  return "查看用户信息";
});
const drawerDescription = computed(() => {
  if (props.mode === "view") return "查看用户所属部门、账号状态和角色授权。";
  return "在同一次保存中维护用户基本信息、所属部门和角色授权。";
});
const fields = computed<AdminFormField<Partial<AccountInfo>>[]>(() => [
  {
    prop: "personnelNo",
    label: "人员编号",
    placeholder: "系统自动生成",
    disabled: true,
    visible: props.mode !== "create"
  },
  {
    prop: "nickname",
    label: "昵称",
    placeholder: "请填写昵称",
    required: true,
    requiredMessage: "昵称不能为空",
    disabled: props.mode === "edit" && !props.canEditProfile
  },
  {
    prop: "password",
    label: "登录密码",
    type: "password",
    placeholder: props.mode === "create" ? "请填写初始密码" : "编辑时不修改密码",
    required: props.mode === "create",
    requiredMessage: "登录密码不能为空",
    disabled: props.mode !== "create"
  },
  {
    prop: "deptId",
    label: "所属部门",
    type: "select",
    placeholder: "请选择所属部门",
    options: props.deptOptions,
    required: props.mode === "create" || props.canEditProfile,
    requiredMessage: "所属部门不能为空",
    disabled: props.mode === "edit" && !props.canEditProfile,
    transform: value => String(value)
  },
  {
    prop: "phone",
    label: "手机号码",
    placeholder: "请填写手机号码",
    required: props.mode === "create",
    requiredMessage: "手机号码不能为空",
    disabled: props.mode === "edit" && !props.canEditProfile,
    rules: [
      {
        pattern: /^1[3-9]\d{9}$/,
        message: "请输入正确的手机号"
      }
    ]
  },
  {
    prop: "idCard",
    label: "身份证号",
    placeholder: "请填写身份证号",
    disabled: props.mode === "edit" && !props.canEditProfile
  },
  {
    prop: "gender",
    label: "性别",
    type: "select",
    options: [
      { label: "男", value: "MALE" },
      { label: "女", value: "FEMALE" },
      { label: "未知", value: "UNKNOWN" }
    ],
    transform: value => (value || undefined) as Gender | undefined,
    disabled: props.mode === "edit" && !props.canEditProfile
  },
  {
    prop: "email",
    label: "邮箱",
    placeholder: "请填写邮箱地址",
    disabled: props.mode === "edit" && !props.canEditProfile,
    rules: [
      {
        pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        message: "请输入正确的邮箱地址"
      }
    ]
  },
  {
    prop: "avatar",
    label: "头像",
    span: 2,
    disabled: props.mode === "edit" && !props.canEditProfile
  },
  {
    prop: "roleIds",
    label: "用户角色",
    type: "checkbox-group",
    options: props.roleOptions,
    span: 2,
    visible: props.mode === "view" || props.canAssignRoles,
    disabled: !props.canAssignRoles
  },
  {
    prop: "remark",
    label: "备注",
    type: "textarea",
    span: 2,
    disabled: props.mode === "edit" && !props.canEditProfile
  },
  {
    prop: "status",
    label: "用户状态",
    type: "select",
    options: [
      { label: "启用", value: "ACTIVE" },
      { label: "禁用", value: "DISABLED" }
    ],
    transform: value => (value || "ACTIVE") as UserStatus,
    disabled: props.mode === "edit" && !props.canEditProfile
  }
]);
</script>
