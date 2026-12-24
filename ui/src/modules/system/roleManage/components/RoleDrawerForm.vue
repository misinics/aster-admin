<template>
  <AdminDrawerProForm
    :open="open"
    :title="drawerTitle"
    :description="drawerDescription"
    :fields="fields"
    :model-value="modelValue"
    :loading="loading"
    :view-mode="viewMode"
    :columns="1"
    @update:open="value => emit('update:open', value)"
    @update:model-value="value => emit('update:modelValue', value)"
    @submit="value => emit('submit', value)"
  >
    <template #field-deptIds="{ value, update, disabled }">
      <TreeCheckboxPanel
        :model-value="normalizeIds(value)"
        title="自定义部门"
        :nodes="deptNodes"
        :disabled="disabled || loading"
        @update:model-value="ids => update(ids.map(String))"
      />
    </template>
  </AdminDrawerProForm>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { AdminDrawerProForm, type AdminFormField } from "@/shared/admin";
import TreeCheckboxPanel, { type TreeCheckboxNode } from "@/modules/system/components/TreeCheckboxPanel.vue";
import { getDeptTree } from "../../api/foundation";
import type { DataScope, DeptInfo, RoleInfo } from "../../api/types";

type DrawerMode = "create" | "edit" | "view";

const props = withDefaults(
  defineProps<{
    open: boolean;
    mode: DrawerMode;
    modelValue: Partial<RoleInfo>;
    loading?: boolean;
  }>(),
  {
    loading: false
  }
);

const emit = defineEmits<{
  "update:open": [boolean];
  "update:modelValue": [Partial<RoleInfo>];
  submit: [Partial<RoleInfo>];
}>();

const deptNodes = ref<TreeCheckboxNode[]>([]);
const viewMode = computed(() => props.mode === "view");
const drawerTitle = computed(() => {
  if (props.mode === "create") return "新增角色信息";
  if (props.mode === "edit") return "编辑角色信息";
  return "查看角色信息";
});
const drawerDescription = computed(() => "角色用于绑定菜单、按钮权限和数据范围，角色编码会参与后端权限判断。");
const dataScopeOptions = [
  { label: "全部数据", value: "ALL" },
  { label: "本部门及子部门", value: "DEPT_AND_CHILDREN" },
  { label: "本部门", value: "DEPT" },
  { label: "仅本人", value: "SELF" },
  { label: "自定义部门", value: "CUSTOM" }
];
const fields = computed<AdminFormField<Partial<RoleInfo>>[]>(() => [
  {
    prop: "name",
    label: "角色名称",
    placeholder: "请填写角色名称",
    required: true,
    requiredMessage: "角色名称不能为空"
  },
  {
    prop: "code",
    label: "角色编码",
    placeholder: "例如 system_admin",
    required: true,
    requiredMessage: "角色编码不能为空"
  },
  {
    prop: "dataScope",
    label: "数据范围",
    type: "select",
    options: dataScopeOptions,
    transform: value => (value || "SELF") as DataScope
  },
  {
    prop: "deptIds",
    label: "自定义部门",
    type: "custom",
    visible: model => model.dataScope === "CUSTOM",
    rules: [
      {
        validator: (value, model) => model.dataScope !== "CUSTOM" || normalizeIds(value).length > 0 || "请选择自定义部门"
      }
    ]
  },
  {
    prop: "description",
    label: "角色描述",
    placeholder: "请填写角色描述"
  },
  {
    prop: "sort",
    label: "排序",
    type: "number",
    placeholder: "数字越小越靠前"
  }
]);

onMounted(async () => {
  deptNodes.value = mapDeptNodes(await getDeptTree());
});

function mapDeptNodes(depts: DeptInfo[] = []): TreeCheckboxNode[] {
  return depts.map(dept => ({
    id: dept.id,
    label: dept.name,
    disabled: dept.enabled === false,
    children: mapDeptNodes(dept.children ?? [])
  }));
}

function normalizeIds(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string | number => typeof item === "string" || typeof item === "number")
    : [];
}
</script>
