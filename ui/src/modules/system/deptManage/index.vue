<template>
  <div class="space-y-3">
    <AdminProTable
      ref="tableRef"
      title="部门列表"
      :columns="columns"
      :request-api="getDeptRows"
      :pageable="false"
      row-key="id"
      table-min-width="960px"
    >
      <template #tableHeader>
        <AuthButton action="create" @click="openDrawer('create')">
          <Plus class="size-4" />
          添加部门
        </AuthButton>
      </template>

      <template #name="{ row }">
        <div class="flex min-w-0 items-center gap-2" :style="{ paddingLeft: `${row.treeDepth * 18}px` }">
          <button
            v-if="row.hasChildren"
            type="button"
            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-primary transition-colors hover:border-primary/30 hover:bg-primary/10"
            @click.stop="toggleDeptExpanded(row)"
          >
            <ChevronDown v-if="row.expanded" class="size-4" />
            <ChevronRight v-else class="size-4" />
          </button>
          <span v-else class="flex size-6 shrink-0 items-center justify-center">
            <CornerDownRight v-if="row.treeDepth" class="size-4 text-muted-foreground/60" />
            <Building2 v-else class="size-4 text-primary" />
          </span>
          <span class="min-w-0 truncate font-medium">{{ row.name }}</span>
        </div>
      </template>

      <template #enabled="{ row }">
        <StatusBadge :value="row.enabled" clickable @click="toggleEnabled(row)" />
      </template>

      <template #operation="{ row }">
        <div class="flex flex-nowrap justify-center gap-1.5">
          <AuthButton
            v-if="row.type === 'REGION'"
            action="create"
            variant="outline"
            size="xs"
            class="border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
            @click="openDrawer('createChild', row)"
          >
            <CirclePlus class="size-3.5" />
            新增子部门
          </AuthButton>
          <AuthButton
            action="view"
            variant="ghost"
            size="xs"
            class="text-info hover:bg-info-soft/70 hover:text-info"
            @click="openDrawer('view', row)"
          >
            <Eye class="size-3.5" />
            查看
          </AuthButton>
          <AuthButton
            action="edit"
            variant="ghost"
            size="xs"
            class="text-warning hover:bg-warning-soft/70 hover:text-warning"
            @click="openDrawer('edit', row)"
          >
            <Pencil class="size-3.5" />
            编辑
          </AuthButton>
          <AuthButton
            action="delete"
            variant="ghost"
            size="xs"
            class="text-destructive hover:bg-destructive/10 hover:text-destructive"
            @click="removeDept(row)"
          >
            <Trash2 class="size-3.5" />
            删除
          </AuthButton>
        </div>
      </template>
    </AdminProTable>

    <AdminDrawerProForm
      v-model:open="drawerOpen"
      v-model="drawerForm"
      :title="drawerTitle"
      :description="drawerDescription"
      :fields="fields"
      :loading="drawerLoading"
      :view-mode="drawerMode === 'view'"
      :columns="1"
      @submit="submitDrawer"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { toast } from "vue-sonner";
import { Building2, ChevronDown, ChevronRight, CirclePlus, CornerDownRight, Eye, Pencil, Plus, Trash2 } from "lucide-vue-next";
import {
  AdminDrawerProForm,
  AdminProTable,
  AuthButton,
  StatusBadge,
  useConfirmAction,
  type AdminColumn,
  type AdminFormField,
  type AdminOption
} from "@/shared/admin";
import { deleteDept, getDeptTree, saveDept } from "../api/foundation";
import type { DeptInfo, DeptType } from "../api/types";

type DrawerMode = "create" | "createChild" | "edit" | "view";
type DeptForm = {
  id?: string;
  parentId?: string;
  name?: string;
  type?: DeptType;
  sort?: number;
  enabled?: boolean;
};
type DeptRow = DeptInfo & {
  treeDepth: number;
  hasChildren: boolean;
  expanded: boolean;
};
type DeptTableExpose = {
  getTableList: () => Promise<void>;
  setTableData: (data: DeptRow[]) => void;
};

const tableRef = ref<DeptTableExpose>();
const rawDeptTree = ref<DeptInfo[]>([]);
const collapsedDeptKeys = ref<Set<string>>(new Set());
const ROOT_DEPT_VALUE = "__ROOT_DEPT__";
const drawerOpen = ref(false);
const drawerLoading = ref(false);
const drawerMode = ref<DrawerMode>("create");
const drawerForm = ref<DeptForm>({
  parentId: ROOT_DEPT_VALUE,
  enabled: true,
  sort: 0
});
const columns: AdminColumn<DeptRow>[] = [
  { prop: "name", label: "部门名称" },
  {
    prop: "type",
    label: "部门类型",
    formatter: value => {
      const map: Record<string, string> = { REGION: "区域", DEPARTMENT: "部门" };
      return map[String(value || "")] || "-";
    }
  },
  { prop: "enabled", label: "状态", align: "center" },
  { prop: "sort", label: "排序", align: "center" },
  { prop: "id", label: "ID" },
  { prop: "operation", label: "操作", width: "350px", align: "center" }
];
const drawerTitle = computed(() => {
  if (drawerMode.value === "create") return "新增部门";
  if (drawerMode.value === "createChild") return "新增子部门";
  if (drawerMode.value === "edit") return "编辑部门";
  return "查看部门";
});
const drawerDescription = computed(() => "部门用于组织用户归属，并参与角色数据范围控制。");
const selectedType = computed(() => drawerForm.value.type ?? "DEPARTMENT");
const fields = computed<AdminFormField<DeptForm>[]>(() => [
  {
    prop: "name",
    label: "部门名称",
    placeholder: "请填写部门名称",
    required: true,
    requiredMessage: "部门名称不能为空"
  },
  {
    prop: "parentId",
    label: "上级部门",
    type: "select",
    placeholder: "请选择上级部门",
    options: parentOptions.value,
    transform: value => String(value),
    visible: selectedType.value === "DEPARTMENT"
  },
  {
    prop: "type",
    label: "部门类型",
    type: "select",
    options: [
      { label: "区域", value: "REGION" },
      { label: "部门", value: "DEPARTMENT" }
    ],
    transform: value => (value || "DEPARTMENT") as DeptType,
    disabled: drawerMode.value === "edit"
  },
  {
    prop: "sort",
    label: "排序",
    type: "number",
    placeholder: "数字越小越靠前"
  },
  {
    prop: "enabled",
    label: "状态",
    type: "select",
    options: [
      { label: "启用", value: true },
      { label: "禁用", value: false }
    ],
    transform: value => value === true || value === "true"
  }
]);
const parentOptions = computed<AdminOption[]>(() => [
  ...flattenRegionOptions(rawDeptTree.value, drawerForm.value.id)
]);

async function getDeptRows() {
  rawDeptTree.value = normalizeDeptTree(await getDeptTree());
  return flattenDeptTree(rawDeptTree.value);
}

function flattenDeptTree(depts: DeptInfo[] = [], depth = 0): DeptRow[] {
  return depts.flatMap(dept => {
    const children = dept.children ?? [];
    const hasChildren = children.length > 0;
    const expanded = hasChildren && !collapsedDeptKeys.value.has(deptKey(dept));
    return [
      {
        ...dept,
        treeDepth: depth,
        hasChildren,
        expanded
      },
      ...(expanded ? flattenDeptTree(children, depth + 1) : [])
    ];
  });
}

function normalizeDeptTree(depts: DeptInfo[] = []): DeptInfo[] {
  return depts.map(dept => ({
    ...dept,
    children: normalizeDeptTree(dept.children ?? [])
  }));
}

function flattenDeptOptions(depts: DeptInfo[] = [], disabledRootId?: string, depth = 0): AdminOption[] {
  return depts.flatMap(dept => {
    const disabled = Boolean(disabledRootId && isDeptOrDescendant(dept, disabledRootId));
    return [
      {
        label: `${"　".repeat(depth)}${dept.name}`,
        value: dept.id,
        disabled
      },
      ...flattenDeptOptions(dept.children ?? [], disabledRootId, depth + 1)
    ];
  });
}

function flattenRegionOptions(depts: DeptInfo[] = [], disabledRootId?: string): AdminOption[] {
  return flattenDeptOptions(depts, disabledRootId).filter(option => {
    const dept = findDept(rawDeptTree.value, String(option.value));
    return dept?.type === "REGION";
  });
}

function findDept(depts: DeptInfo[], id: string): DeptInfo | undefined {
  for (const dept of depts) {
    if (dept.id === id) return dept;
    const child = findDept(dept.children ?? [], id);
    if (child) return child;
  }
  return undefined;
}

function isDeptOrDescendant(dept: DeptInfo, targetId: string): boolean {
  if (dept.id === targetId) return true;
  return (dept.children ?? []).some(child => isDeptOrDescendant(child, targetId));
}

function deptKey(dept: DeptInfo) {
  return String(dept.id ?? dept.name);
}

function toggleDeptExpanded(row: DeptRow) {
  if (!row.hasChildren) return;

  const nextKeys = new Set(collapsedDeptKeys.value);
  const key = deptKey(row);
  if (nextKeys.has(key)) {
    nextKeys.delete(key);
  } else {
    nextKeys.add(key);
  }

  collapsedDeptKeys.value = nextKeys;
  tableRef.value?.setTableData(flattenDeptTree(rawDeptTree.value));
}

function openDrawer(mode: DrawerMode, row?: DeptRow) {
  drawerMode.value = mode;
  drawerLoading.value = false;

  if (mode === "create") {
    drawerForm.value = {
      parentId: ROOT_DEPT_VALUE,
      type: "REGION",
      enabled: true,
      sort: 0
    };
    drawerOpen.value = true;
    return;
  }

  if (mode === "createChild") {
    drawerForm.value = {
      parentId: row?.id,
      type: "DEPARTMENT",
      enabled: true,
      sort: 0
    };
    drawerOpen.value = true;
    return;
  }

  drawerForm.value = {
    id: row?.id,
    parentId: row?.parentId ?? ROOT_DEPT_VALUE,
    name: row?.name,
    type: row?.type || "DEPARTMENT",
    sort: row?.sort,
    enabled: row?.enabled
  };
  drawerOpen.value = true;
}

async function submitDrawer(form: DeptForm) {
  const name = form.name?.trim() || "";
  drawerLoading.value = true;
  try {
    await saveDept({
      ...form,
      name,
      sort: Number(form.sort ?? 0),
      enabled: form.enabled !== false,
      parentId: form.type === "REGION" || form.parentId === ROOT_DEPT_VALUE ? "" : form.parentId
    });
    toast.success(drawerMode.value === "edit" ? "编辑部门信息成功" : "新增部门信息成功");
    drawerOpen.value = false;
    await tableRef.value?.getTableList();
  } finally {
    drawerLoading.value = false;
  }
}

async function toggleEnabled(row: DeptRow) {
  const nextEnabled = !row.enabled;
  const confirmed = await useConfirmAction({
    title: "切换部门状态",
    message: `确认${nextEnabled ? "启用" : "禁用"}该部门？`,
    successMessage: "操作成功",
    action: () => saveDept({ ...row, enabled: nextEnabled, children: undefined })
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}

async function removeDept(row: DeptRow) {
  const confirmed = await useConfirmAction({
    title: "删除部门",
    message: "删除部门信息后将不可恢复，且存在子部门或用户时不允许删除。是否确认删除？",
    successMessage: "删除成功",
    action: () => deleteDept(row.id)
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}
</script>
