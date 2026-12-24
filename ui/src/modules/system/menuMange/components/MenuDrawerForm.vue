<template>
  <AdminDrawerProForm
    :open="open"
    :title="drawerTitle"
    :fields="fields"
    :model-value="modelValue"
    :loading="loading"
    :view-mode="viewMode"
    @update:open="value => emit('update:open', value)"
    @update:model-value="value => emit('update:modelValue', value)"
    @submit="value => emit('submit', value)"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { AdminDrawerProForm, LucideIconPicker, type AdminFormField } from "@/shared/admin";
import type { MenuInfo, MenuType } from "../../api/types";

type DrawerMode = "create" | "createChild" | "edit" | "view";

const props = withDefaults(
  defineProps<{
    open: boolean;
    mode: DrawerMode;
    modelValue: Partial<MenuInfo>;
    loading?: boolean;
  }>(),
  {
    loading: false
  }
);

const emit = defineEmits<{
  "update:open": [boolean];
  "update:modelValue": [Partial<MenuInfo>];
  submit: [Partial<MenuInfo>];
}>();

const viewMode = computed(() => props.mode === "view");
const drawerTitle = computed(() => {
  if (props.mode === "create") return "新增菜单信息";
  if (props.mode === "createChild") return "新增子菜单信息";
  if (props.mode === "edit") return "编辑菜单信息";
  return "查看菜单信息";
});
const fields = computed<AdminFormField<Partial<MenuInfo>>[]>(() => [
  {
    prop: "title",
    label: "菜单名称",
    placeholder: "请填写菜单名称",
    required: true,
    requiredMessage: "菜单名称不能为空"
  },
  {
    prop: "type",
    label: "菜单类型",
    type: "select",
    disabled: props.mode === "createChild",
    required: true,
    requiredMessage: "菜单类型不能为空",
    options: [
      { label: "目录", value: "DIRECTORY" },
      { label: "菜单", value: "MENU" },
      { label: "按钮", value: "BUTTON" },
      { label: "外链", value: "LINK" }
    ],
    transform: value => (value || "MENU") as MenuType
  },
  {
    prop: "sort",
    label: "菜单排序",
    type: "number",
    placeholder: "请填写菜单排序",
    required: true,
    requiredMessage: "菜单排序不能为空"
  },
  {
    prop: "path",
    label: "菜单路径",
    placeholder: "请填写菜单路径",
    required: model => model.type !== "BUTTON",
    requiredMessage: "菜单路径不能为空"
  },
  {
    prop: "name",
    label: "路由名称",
    placeholder: "请填写路由名称",
    required: model => model.type !== "BUTTON",
    requiredMessage: "路由名称不能为空"
  },
  {
    prop: "component",
    label: "组件路径",
    placeholder: props.modelValue.type === "DIRECTORY" ? "目录可不填组件路径" : "请填写组件路径",
    required: model => model.type === "MENU",
    requiredMessage: "组件路径不能为空"
  },
  {
    prop: "permission",
    label: "权限标识",
    placeholder: "例如 system:user:list"
  },
  {
    prop: "icon",
    label: "菜单图标",
    type: "custom",
    component: LucideIconPicker,
    span: 2,
    required: true,
    requiredMessage: "菜单图标不能为空"
  },
  {
    prop: "hidden",
    label: "显示状态",
    type: "select",
    options: [
      { label: "显示", value: false },
      { label: "隐藏", value: true }
    ],
    transform: value => Boolean(value)
  }
]);
</script>
