<template>
  <AdminProTable
    ref="tableRef"
    title="在线用户"
    :columns="columns"
    :request-api="getOnlineUserPage"
    table-min-width="1180px"
  >
    <template #roles="{ row }">
      <span>{{ roleNames(row) }}</span>
    </template>
    <template #operation="{ row }">
      <AuthButton action="kick" variant="ghost" size="xs" class="text-destructive hover:bg-destructive/10 hover:text-destructive" @click="kick(row)">
        <LogOut class="size-3.5" />
        强退
      </AuthButton>
    </template>
  </AdminProTable>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { LogOut } from "lucide-vue-next";
import { AdminProTable, AuthButton, useConfirmAction, type AdminColumn } from "@/shared/admin";
import { getOnlineUserPage, kickOnlineUser } from "../api/foundation";
import type { OnlineUserInfo } from "../api/types";

type TableExpose = {
  getTableList: () => Promise<void>;
};

const tableRef = ref<TableExpose>();

const columns: AdminColumn<OnlineUserInfo>[] = [
  { prop: "username", label: "账号", search: { type: "input", placeholder: "请输入账号" } },
  { prop: "nickname", label: "昵称", search: { type: "input", placeholder: "请输入昵称" } },
  { prop: "roles", label: "角色" },
  { prop: "ip", label: "IP", search: { type: "input", placeholder: "请输入 IP" } },
  { prop: "userAgent", label: "UserAgent" },
  { prop: "loginAt", label: "登录时间" },
  { prop: "lastUsedAt", label: "最近活跃" },
  { prop: "operation", label: "操作", width: "100px", align: "center" }
];

function roleNames(row: OnlineUserInfo) {
  return row.roles?.map(role => role.name).join(", ") || "-";
}

async function kick(row: OnlineUserInfo) {
  const confirmed = await useConfirmAction({
    title: "强退在线用户",
    message: `确认强制退出 ${row.username} 的该次会话？`,
    successMessage: "已强制退出",
    action: () => kickOnlineUser(row.sessionId)
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}
</script>
