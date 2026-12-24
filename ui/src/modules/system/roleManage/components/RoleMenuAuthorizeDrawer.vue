<template>
  <AdminDrawerForm
    :open="open"
    :title="`授权菜单 - ${role?.name || ''}`"
    :loading="loading"
    @update:open="value => emit('update:open', value)"
    @cancel="emit('update:open', false)"
    @submit="submit"
  >
    <TreeCheckboxPanel
      v-model="selectedIds"
      title="授权菜单"
      :nodes="menuNodes"
      :disabled="loading"
    />
  </AdminDrawerForm>
</template>

<script setup lang="ts">
import { watch, ref } from "vue";
import { toast } from "vue-sonner";
import { AdminDrawerForm } from "@/shared/admin";
import TreeCheckboxPanel, { type TreeCheckboxNode } from "@/modules/system/components/TreeCheckboxPanel.vue";
import { normalizeTreeSelection } from "@/modules/system/utils/treeSelection";
import { getMenuTree } from "../../api/menu";
import { authorizeRoleMenus, getRoleMenus } from "../../api/role";
import type { MenuInfo, RoleInfo } from "../../api/types";

const props = defineProps<{
  open: boolean;
  role?: RoleInfo;
}>();

const emit = defineEmits<{
  "update:open": [boolean];
  saved: [];
}>();

const loading = ref(false);
const menuNodes = ref<TreeCheckboxNode[]>([]);
const selectedIds = ref<Array<string | number>>([]);

watch(
  () => props.open,
  open => {
    if (open) void loadData();
  }
);

async function loadData() {
  if (!props.role?.id) return;

  loading.value = true;
  try {
    const [menus, authorizedMenus] = await Promise.all([
      getMenuTree(),
      getRoleMenus(props.role.id)
    ]);
    menuNodes.value = mapMenuNodes(menus);
    selectedIds.value = normalizeTreeSelection(normalizeIds(authorizedMenus), menuNodes.value);
  } finally {
    loading.value = false;
  }
}

function mapMenuNodes(menus: MenuInfo[] = []): TreeCheckboxNode[] {
  return menus.map(menu => ({
    id: menu.id,
    label: menu.title,
    disabled: Boolean(menu.hidden),
    children: mapMenuNodes(menu.children ?? [])
  }));
}

function normalizeIds(source: unknown): Array<string | number> {
  if (!Array.isArray(source)) return [];
  return source
    .map(item => {
      if (typeof item === "string" || typeof item === "number") return item;
      if (item && typeof item === "object" && "id" in item) {
        return (item as { id?: string | number }).id;
      }
      return undefined;
    })
    .filter((id): id is string | number => id !== undefined);
}

async function submit() {
  if (!props.role?.id) return;

  loading.value = true;
  try {
    await authorizeRoleMenus({
      roleId: props.role.id,
      menuIds: normalizeTreeSelection(selectedIds.value, menuNodes.value).map(String)
    });
    toast.success("授权菜单成功");
    emit("update:open", false);
    emit("saved");
  } finally {
    loading.value = false;
  }
}
</script>
