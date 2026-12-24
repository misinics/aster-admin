<template>
  <div class="space-y-3">
    <AdminProTable
      ref="tableRef"
      title="角色列表"
      :columns="columns"
      :request-api="getRoleTable"
    >
      <template #tableHeader>
        <AuthButton action="create" @click="openDrawer('create')">
          <Plus class="size-4" />
          添加平台角色
        </AuthButton>
      </template>

      <template #operation="{ row }">
        <div class="flex flex-nowrap justify-center gap-1.5">
          <AuthButton
            action="authorizeMenu"
            variant="outline"
            size="xs"
            class="border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
            @click="openAuthorize(row)"
          >
            <MenuIcon class="size-3.5" />
            授权菜单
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
            @click="removeRole(row)"
          >
            <Trash2 class="size-3.5" />
            删除
          </AuthButton>
        </div>
      </template>

      <template #dataScope="{ row }">
        <span>{{ dataScopeLabel(row.dataScope) }}</span>
      </template>
    </AdminProTable>

    <RoleDrawerForm
      v-model:open="drawerOpen"
      v-model="drawerForm"
      :mode="drawerMode"
      :loading="drawerLoading"
      @submit="submitDrawer"
    />

    <RoleMenuAuthorizeDrawer
      v-model:open="menuAuthorizeOpen"
      :role="authorizeRole"
      @saved="tableRef?.getTableList()"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { toast } from "vue-sonner";
import {
  Eye,
  Menu as MenuIcon,
  Pencil,
  Plus,
  Trash2
} from "lucide-vue-next";
import {
  AdminProTable,
  AuthButton,
  useConfirmAction,
  type AdminColumn
} from "@/shared/admin";
import RoleDrawerForm from "./components/RoleDrawerForm.vue";
import RoleMenuAuthorizeDrawer from "./components/RoleMenuAuthorizeDrawer.vue";
import {
  deleteRole,
  getRoleDetail,
  getRolePage,
  saveRole
} from "../api/role";
import type { RoleInfo, RolePageParams } from "../api/types";

type DrawerMode = "create" | "edit" | "view";
type RoleTableExpose = {
  getTableList: () => Promise<void>;
};

const tableRef = ref<RoleTableExpose>();
const drawerOpen = ref(false);
const drawerLoading = ref(false);
const drawerMode = ref<DrawerMode>("create");
const menuAuthorizeOpen = ref(false);
const authorizeRole = ref<RoleInfo>();
const drawerForm = ref<Partial<RoleInfo>>({});

const columns: AdminColumn<RoleInfo>[] = [
  {
    prop: "name",
    label: "角色名称",
    search: {
      type: "input",
      placeholder: "请输入角色名称"
    }
  },
  {
    prop: "code",
    label: "角色编码",
    search: {
      type: "input",
      placeholder: "请输入角色编码"
    }
  },
  {
    prop: "description",
    label: "角色描述"
  },
  {
    prop: "dataScope",
    label: "数据范围",
    formatter: value => dataScopeLabel(String(value || "SELF"))
  },
  {
    prop: "operation",
    label: "操作",
    width: "340px",
    align: "center"
  }
];

function getRoleTable(params: Record<string, unknown>) {
  return getRolePage(params as unknown as RolePageParams);
}

async function openDrawer(mode: DrawerMode, row?: RoleInfo) {
  drawerMode.value = mode;
  drawerLoading.value = false;

  if (mode === "create") {
    drawerForm.value = {};
    drawerOpen.value = true;
    return;
  }

  drawerOpen.value = true;
  drawerLoading.value = true;
  try {
    if (!row?.id) return;
    const detail = await getRoleDetail(row.id);
    drawerForm.value = {
      ...row,
      ...detail,
      deptIds: normalizeDeptIds(detail)
    };
  } finally {
    drawerLoading.value = false;
  }
}

async function submitDrawer(form: Partial<RoleInfo>) {
  const code = form.code?.trim() || "";
  const name = form.name?.trim() || "";
  const description = form.description?.trim() || "";
  drawerLoading.value = true;
  try {
    await saveRole({
      ...form,
      code,
      name,
      description,
      dataScope: form.dataScope || "SELF",
      deptIds: form.dataScope === "CUSTOM" ? form.deptIds ?? [] : []
    });
    toast.success(drawerMode.value === "create" ? "新增角色信息成功" : "编辑角色信息成功");
    drawerOpen.value = false;
    await tableRef.value?.getTableList();
  } finally {
    drawerLoading.value = false;
  }
}

async function removeRole(row: RoleInfo) {
  const confirmed = await useConfirmAction({
    title: "删除角色",
    message: "删除角色信息后将不可恢复，是否确认删除？",
    successMessage: "删除成功",
    action: () => deleteRole(row.id)
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}

function openAuthorize(row: RoleInfo) {
  authorizeRole.value = row;
  menuAuthorizeOpen.value = true;
}

function normalizeDeptIds(role: RoleInfo) {
  return (role.roleDepts ?? [])
    .map(item => item.deptId)
    .filter((id): id is string => typeof id === "string");
}

function dataScopeLabel(value?: string) {
  const labels: Record<string, string> = {
    ALL: "全部数据",
    DEPT_AND_CHILDREN: "本部门及子部门",
    DEPT: "本部门",
    SELF: "仅本人",
    CUSTOM: "自定义部门"
  };
  return labels[value || "SELF"] || "仅本人";
}
</script>
