<template>
  <div class="space-y-3">
    <AdminProTable
      ref="tableRef"
      title="菜单列表"
      :columns="columns"
      :request-api="getMenuTable"
      :pageable="false"
      row-key="id"
      table-min-width="1580px"
    >
      <template #tableHeader>
        <AuthButton action="create" @click="openDrawer('create')">
          <Plus class="size-4" />
          添加菜单
        </AuthButton>
      </template>

      <template #title="{ row }">
        <div class="flex min-w-0 items-center gap-2" :style="{ paddingLeft: `${row.treeDepth * 18}px` }">
          <button
            v-if="row.hasChildren"
            type="button"
            class="flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-primary transition-colors hover:border-primary/30 hover:bg-primary/10"
            @click.stop="toggleMenuExpanded(row)"
          >
            <ChevronDown v-if="row.expanded" class="size-4" />
            <ChevronRight v-else class="size-4" />
          </button>
          <span v-else class="flex size-6 shrink-0 items-center justify-center">
            <CornerDownRight v-if="row.treeDepth" class="size-4 text-muted-foreground/60" />
            <FolderTree v-else class="size-4 text-primary" />
          </span>
          <span class="min-w-0 truncate font-medium">{{ row.title }}</span>
        </div>
      </template>

      <template #icon="{ row }">
        <div class="flex items-center justify-center gap-2">
          <component :is="menuIconComponent(row.icon || undefined)" class="size-4 text-primary" />
          <span class="max-w-28 truncate text-xs text-muted-foreground">{{ row.icon || "-" }}</span>
        </div>
      </template>

      <template #type="{ row }">
        <Badge :variant="row.type === 'DIRECTORY' ? 'info' : row.type === 'BUTTON' ? 'secondary' : 'success'">
          {{ row.type || "-" }}
        </Badge>
      </template>

      <template #hidden="{ row }">
        <StatusBadge :value="!row.hidden" />
      </template>

      <template #operation="{ row }">
        <div class="flex flex-nowrap justify-center gap-1.5">
          <AuthButton
            v-if="row.type === 'DIRECTORY' || row.type === 'MENU'"
            action="create"
            variant="outline"
            size="xs"
            class="border-primary/30 bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary"
            @click="openDrawer('createChild', row)"
          >
            <CirclePlus class="size-3.5" />
            新增子菜单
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
            @click="removeMenu(row)"
          >
            <Trash2 class="size-3.5" />
            删除
          </AuthButton>
        </div>
      </template>
    </AdminProTable>

    <MenuDrawerForm
      v-model:open="drawerOpen"
      v-model="drawerForm"
      :mode="drawerMode"
      :loading="drawerLoading"
      @submit="submitDrawer"
    />
  </div>
</template>

<script setup lang="ts">
import type { Component } from "vue";
import { ref } from "vue";
import { toast } from "vue-sonner";
import {
  Circle,
  CirclePlus,
  ChevronDown,
  ChevronRight,
  CornerDownRight,
  Eye,
  FolderTree,
  Pencil,
  Plus,
  Trash2
} from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import {
  AdminProTable,
  AuthButton,
  StatusBadge,
  useConfirmAction,
  type AdminColumn
} from "@/shared/admin";
import { resolveLucideIcon } from "@/shared/icons/lucide";
import {
  deleteMenu,
  getMenuDetail,
  getMenuTree,
  saveMenu
} from "../api/menu";
import type { MenuInfo, MenuType } from "../api/types";
import MenuDrawerForm from "./components/MenuDrawerForm.vue";

type DrawerMode = "create" | "createChild" | "edit" | "view";
type MenuRow = MenuInfo & {
  treeDepth: number;
  hasChildren: boolean;
  expanded: boolean;
};
type MenuTableExpose = {
  getTableList: () => Promise<void>;
  setTableData: (data: MenuRow[]) => void;
};

const tableRef = ref<MenuTableExpose>();
const rawMenuTree = ref<MenuInfo[]>([]);
const collapsedMenuKeys = ref<Set<string>>(new Set());
const drawerOpen = ref(false);
const drawerLoading = ref(false);
const drawerMode = ref<DrawerMode>("create");
const drawerForm = ref<Partial<MenuInfo>>({
  type: "DIRECTORY",
  parentId: null,
  hidden: false
});

const columns: AdminColumn<MenuRow>[] = [
  { prop: "title", label: "菜单名称" },
  { prop: "icon", label: "菜单图标", align: "center" },
  { prop: "type", label: "类型", align: "center" },
  { prop: "name", label: "路由名称" },
  { prop: "path", label: "菜单路径" },
  { prop: "component", label: "组件路径" },
  { prop: "permission", label: "权限标识" },
  { prop: "hidden", label: "显示状态", align: "center" },
  { prop: "operation", label: "操作", width: "350px", align: "center" }
];

async function getMenuTable() {
  rawMenuTree.value = normalizeMenuTree(await getMenuTree());
  return flattenMenuTree(rawMenuTree.value);
}

function flattenMenuTree(menus: MenuInfo[] = [], depth = 0): MenuRow[] {
  return menus.flatMap(menu => {
    const children = menu.children ?? [];
    const hasChildren = children.length > 0;
    const expanded = hasChildren && !collapsedMenuKeys.value.has(menuKey(menu));
    return [
      {
        ...menu,
        treeDepth: depth,
        hasChildren,
        expanded
      },
      ...(expanded ? flattenMenuTree(children, depth + 1) : [])
    ];
  });
}

function normalizeMenuTree(menus: MenuInfo[] = []): MenuInfo[] {
  return menus.map(menu => ({
    ...menu,
    children: normalizeMenuTree(menu.children ?? [])
  }));
}

function menuKey(menu: MenuInfo) {
  return String(menu.id ?? menu.path ?? menu.title);
}

function toggleMenuExpanded(row: MenuRow) {
  if (!row.hasChildren) return;

  const nextKeys = new Set(collapsedMenuKeys.value);
  const key = menuKey(row);

  if (nextKeys.has(key)) {
    nextKeys.delete(key);
  } else {
    nextKeys.add(key);
  }

  collapsedMenuKeys.value = nextKeys;
  tableRef.value?.setTableData(flattenMenuTree(rawMenuTree.value));
}

function menuIconComponent(name?: string): Component {
  return resolveLucideIcon(name) || Circle;
}

async function openDrawer(mode: DrawerMode, row?: MenuRow) {
  drawerMode.value = mode;
  drawerLoading.value = false;

  if (mode === "create") {
    drawerForm.value = {
      parentId: null,
      type: "DIRECTORY",
      hidden: false
    };
    drawerOpen.value = true;
    return;
  }

  if (mode === "createChild") {
    drawerForm.value = {
      parentId: row?.id,
      type: "MENU",
      hidden: false
    };
    drawerOpen.value = true;
    return;
  }

  drawerOpen.value = true;
  drawerLoading.value = true;
  try {
    if (!row?.id) return;
    const detail = await getMenuDetail(row.id);
    drawerForm.value = {
      ...row,
      ...detail
    };
  } finally {
    drawerLoading.value = false;
  }
}

async function submitDrawer(form: Partial<MenuInfo>) {
  const title = trimField(form, "title");
  const type = (trimField(form, "type") || "MENU") as MenuType;
  const sort = Number(form.sort ?? 0);
  const path = trimField(form, "path");
  const name = trimField(form, "name");
  const component = trimField(form, "component");
  const icon = trimField(form, "icon");
  const permission = trimField(form, "permission");
  drawerLoading.value = true;
  try {
    await saveMenu({
      ...form,
      title,
      type,
      sort,
      path,
      name,
      component,
      icon,
      permission,
      hidden: Boolean(form.hidden),
      parentId: form.parentId || undefined
    });
    toast.success(drawerMode.value === "edit" ? "编辑菜单信息成功" : "新增菜单信息成功");
    drawerOpen.value = false;
    await tableRef.value?.getTableList();
  } finally {
    drawerLoading.value = false;
  }
}

function trimField(form: Partial<MenuInfo>, key: keyof MenuInfo) {
  const value = form[key];
  return typeof value === "string" || typeof value === "number" ? String(value).trim() : "";
}

async function removeMenu(row: MenuRow) {
  const confirmed = await useConfirmAction({
    title: "删除菜单",
    message: "删除菜单信息后将不可恢复，是否确认删除？",
    successMessage: "删除成功",
    action: () => deleteMenu(row.id)
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}
</script>
