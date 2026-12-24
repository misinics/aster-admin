<template>
  <div class="grid gap-3 xl:grid-cols-[260px_minmax(0,1fr)]">
    <DeptUserTree v-model="selectedDeptId" :depts="deptTree" @select="handleDeptSelect" />

    <div class="min-w-0 space-y-3">
      <AdminProTable
        ref="tableRef"
        :title="tableTitle"
        :description="tableDescription"
        :columns="columns"
        :request-api="getAccountTable"
      >
        <template #tableHeader>
          <AuthButton action="create" @click="openDrawer('create')">
            <Plus class="size-4" />
            添加平台管理员
          </AuthButton>
        </template>

        <template #avatar="{ row }">
          <Avatar size="base">
            <AvatarImage v-if="row.avatar" :src="row.avatar" />
            <AvatarFallback>{{ row.nickname?.slice(0, 1) || row.username?.slice(0, 1) || "管" }}</AvatarFallback>
          </Avatar>
        </template>

        <template #userRoles="{ row }">
          <span>{{ roleNames(row) }}</span>
        </template>

        <template #dept="{ row }">
          <span>{{ row.dept?.name || "-" }}</span>
        </template>

        <template #status="{ row }">
          <StatusBadge :value="row.status" :clickable="canEditProfile" @click="toggleStatus(row)" />
        </template>

        <template #lockedUntil="{ row }">
          <span :class="row.lockedUntil ? 'font-medium text-destructive' : 'text-muted-foreground'">
            {{ row.lockedUntil || "未锁定" }}
          </span>
        </template>

        <template #operation="{ row }">
          <div class="flex flex-nowrap justify-center gap-1.5">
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
              action="resetPassword"
              variant="ghost"
              size="xs"
              class="text-info hover:bg-info-soft/70 hover:text-info"
              @click="openResetPassword(row)"
            >
              <KeyRound class="size-3.5" />
              重置
            </AuthButton>
            <AuthButton
              v-if="row.lockedUntil"
              action="unlock"
              variant="ghost"
              size="xs"
              class="text-success hover:bg-success-soft/70 hover:text-success"
              @click="unlock(row)"
            >
              <LockOpen class="size-3.5" />
              解锁
            </AuthButton>
            <AuthButton
              action="delete"
              variant="ghost"
              size="xs"
              class="text-destructive hover:bg-destructive/10 hover:text-destructive"
              @click="removeAccount(row)"
            >
              <Trash2 class="size-3.5" />
              删除
            </AuthButton>
          </div>
        </template>
      </AdminProTable>

      <AccountDrawerForm
        v-model:open="drawerOpen"
        v-model="drawerForm"
        :mode="drawerMode"
        :loading="drawerLoading"
        :dept-options="deptOptions"
        :role-options="roleOptions"
        :can-edit-profile="canEditProfile"
        :can-assign-roles="canAssignRoles"
        @submit="submitDrawer"
      />

      <AdminDrawerProForm
        v-model:open="resetOpen"
        v-model="resetForm"
        title="重置登录密码"
        :fields="resetFields"
        :loading="resetLoading"
        :columns="1"
        submit-text="重置密码"
        @submit="submitResetPassword"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { toast } from "vue-sonner";
import { Eye, KeyRound, LockOpen, Pencil, Plus, Trash2 } from "lucide-vue-next";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuthStore } from "@/app/stores/auth";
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
import {
  deleteAccount,
  getAccountDetail,
  getAccountPage,
  getUserDeptTree,
  getUserRoleOptions,
  resetAccountPassword,
  saveAccount,
  toggleAccountStatus,
  unlockAccount
} from "../api/account";
import type { AccountInfo, AccountPageParams, DeptInfo, UserStatus } from "../api/types";
import AccountDrawerForm from "./components/AccountDrawerForm.vue";
import DeptUserTree from "./components/DeptUserTree.vue";

type DrawerMode = "create" | "edit" | "view";
type AccountTableExpose = {
  getTableList: () => Promise<void>;
  search: () => void;
};

const authStore = useAuthStore();
const tableRef = ref<AccountTableExpose>();
const deptTree = ref<DeptInfo[]>([]);
const selectedDeptId = ref<string>();
const drawerOpen = ref(false);
const drawerLoading = ref(false);
const drawerMode = ref<DrawerMode>("create");
const drawerForm = ref<Partial<AccountInfo>>({
  status: "ACTIVE",
  roleIds: []
});
const resetOpen = ref(false);
const resetLoading = ref(false);
const resetForm = ref<{ id?: string; username?: string; password: string }>({ password: "" });
const roleOptions = ref<AdminOption[]>([]);
const isSuperAdmin = computed(() => authStore.userInfo.roles?.includes("super_admin") === true);
const canEditProfile = computed(
  () => isSuperAdmin.value || authStore.userInfo.permissions?.includes("system:user:update") === true
);
const canAssignRoles = computed(
  () => isSuperAdmin.value || authStore.userInfo.permissions?.includes("system:user:updateRole") === true
);
const deptOptions = computed<AdminOption[]>(() => flattenDeptOptions(deptTree.value));
const selectedDept = computed(() => findDept(deptTree.value, selectedDeptId.value));
const tableTitle = computed(() => (selectedDept.value ? `${selectedDept.value.name} · 用户` : "全部用户"));
const tableDescription = computed(() =>
  selectedDept.value ? "显示该部门及其下级部门中的用户" : "显示当前数据权限范围内的全部用户"
);

const enableStatusOptions = [
  { label: "启用", value: "ACTIVE" },
  { label: "禁用", value: "DISABLED" }
];

const columns: AdminColumn<AccountInfo>[] = [
  { prop: "personnelNo", label: "人员编号" },
  { prop: "nickname", label: "管理员名称", search: { type: "input", placeholder: "请输入管理员名称" } },
  { prop: "avatar", label: "头像" },
  { prop: "phone", label: "手机号码", search: { type: "input", placeholder: "请输入手机号码" } },
  {
    prop: "gender",
    label: "性别",
    formatter: value => {
      const map: Record<string, string> = { MALE: "男", FEMALE: "女", UNKNOWN: "未知" };
      return map[String(value || "")] || "-";
    }
  },
  { prop: "idCard", label: "身份证号" },
  { prop: "dept", label: "所属部门" },
  { prop: "createdAt", label: "创建时间" },
  { prop: "lastLoginAt", label: "最近登录时间" },
  { prop: "loginFailedCount", label: "失败次数", align: "center" },
  { prop: "lockedUntil", label: "锁定至" },
  { prop: "userRoles", label: "角色" },
  {
    prop: "status",
    label: "可用状态",
    options: enableStatusOptions,
    search: { type: "select", options: enableStatusOptions, placeholder: "请选择可用状态" }
  },
  { prop: "operation", label: "操作", width: "360px", align: "center" }
];

const resetFields = computed<AdminFormField<typeof resetForm.value>[]>(() => [
  {
    prop: "username",
    label: "登录账号",
    disabled: true
  },
  {
    prop: "password",
    label: "新密码",
    type: "password",
    placeholder: "请输入不少于 8 位的新密码",
    required: true,
    requiredMessage: "新密码不能为空",
    rules: [
      {
        validator: value => String(value || "").length >= 8 || "新密码不能少于 8 位"
      }
    ]
  }
]);

function getAccountTable(params: Record<string, unknown>) {
  return getAccountPage({
    ...(params as unknown as AccountPageParams),
    deptId: selectedDeptId.value
  });
}

function roleNames(row: AccountInfo) {
  return (
    row.userRoles
      ?.map(item => item.role?.name)
      .filter(Boolean)
      .join(", ") || "-"
  );
}

async function loadRoleOptions() {
  if (!canAssignRoles.value) {
    roleOptions.value = [];
    return;
  }

  const roles = await getUserRoleOptions();
  roleOptions.value = roles.map(role => ({
    label: role.name,
    value: role.id
  }));
}

async function loadDeptTree() {
  deptTree.value = normalizeDeptTree(await getUserDeptTree());
}

async function openDrawer(mode: DrawerMode, row?: AccountInfo) {
  drawerMode.value = mode;
  drawerLoading.value = false;
  await loadRoleOptions();

  if (mode === "create") {
    drawerForm.value = {
      status: "ACTIVE",
      deptId: selectedDeptId.value,
      roleIds: canAssignRoles.value ? [] : undefined
    };
    drawerOpen.value = true;
    return;
  }

  drawerOpen.value = true;
  drawerLoading.value = true;
  try {
    if (!row?.id) return;
    const detail = await getAccountDetail(row.id);
    ensureAssignedRoleOptions(detail);
    drawerForm.value = {
      ...row,
      ...detail,
      roleIds: normalizeRoleIds(detail.userRoles ?? row?.userRoles)
    };
  } finally {
    drawerLoading.value = false;
  }
}

function normalizeRoleIds(roleList?: AccountInfo["userRoles"]) {
  return (roleList ?? []).map(role => role.roleId).filter((id): id is string => typeof id === "string");
}

async function submitDrawer(form: Partial<AccountInfo>) {
  const nickname = form.nickname?.trim() || "";
  const phone = form.phone?.trim() || "";
  const roleIds = canAssignRoles.value ? (form.roleIds ?? []) : undefined;
  drawerLoading.value = true;
  try {
    const profile = {
      nickname,
      email: form.email,
      phone,
      idCard: form.idCard,
      gender: form.gender,
      remark: form.remark,
      avatar: form.avatar,
      status: (form.status || "ACTIVE") as UserStatus,
      deptId: form.deptId
    };
    const payload: Partial<AccountInfo> = form.id
      ? {
          id: form.id,
          ...(canEditProfile.value ? profile : {}),
          ...(canAssignRoles.value ? { roleIds } : {})
        }
      : {
          ...profile,
          password: form.password,
          ...(canAssignRoles.value ? { roleIds } : {})
        };
    const savedAccount = await saveAccount(payload);
    syncCurrentUser(savedAccount);
    toast.success(drawerMode.value === "create" ? "新增用户信息成功" : "编辑用户信息成功");
    drawerOpen.value = false;
    await tableRef.value?.getTableList();
  } finally {
    drawerLoading.value = false;
  }
}

function syncCurrentUser(account: AccountInfo) {
  if (account.id !== authStore.userInfo.id) return;

  authStore.setUserInfo({
    ...authStore.userInfo,
    username: account.username,
    nickname: account.nickname,
    email: account.email || "",
    phone: account.phone || "",
    avatar: account.avatar || "",
    status: account.status,
    roles: authStore.userInfo.roles,
    permissions: authStore.userInfo.permissions
  });
}

function handleDeptSelect() {
  tableRef.value?.search();
}

function flattenDeptOptions(depts: DeptInfo[], depth = 0): AdminOption[] {
  return depts.flatMap(dept => [
    {
      label: `${"　".repeat(depth)}${dept.name}`,
      value: dept.id,
      disabled: dept.enabled === false || dept.type === "REGION"
    },
    ...flattenDeptOptions(dept.children ?? [], depth + 1)
  ]);
}

function normalizeDeptTree(depts: DeptInfo[]): DeptInfo[] {
  return depts.map(dept => ({
    ...dept,
    children: normalizeDeptTree(dept.children ?? [])
  }));
}

function findDept(depts: DeptInfo[], deptId?: string): DeptInfo | undefined {
  if (!deptId) return undefined;
  for (const dept of depts) {
    if (dept.id === deptId) return dept;
    const child = findDept(dept.children ?? [], deptId);
    if (child) return child;
  }
  return undefined;
}

function ensureAssignedRoleOptions(user: AccountInfo) {
  const assignedOptions = (user.userRoles ?? [])
    .map(item => item.role)
    .filter((role): role is NonNullable<typeof role> => Boolean(role?.id && role.name))
    .map(role => ({ label: role.name, value: role.id }));
  const optionIds = new Set(roleOptions.value.map(option => option.value));
  roleOptions.value = [...roleOptions.value, ...assignedOptions.filter(option => !optionIds.has(option.value))];
}

onMounted(() => {
  void loadDeptTree();
});

function openResetPassword(row: AccountInfo) {
  resetForm.value = {
    id: row.id,
    username: row.username,
    password: ""
  };
  resetOpen.value = true;
}

async function submitResetPassword(form: typeof resetForm.value) {
  if (!form.id) return;
  resetLoading.value = true;
  try {
    const result = await resetAccountPassword({ id: form.id, password: form.password });
    toast.success(`密码已重置，已失效 ${result.revokedSessions ?? 0} 个会话`);
    resetOpen.value = false;
    await tableRef.value?.getTableList();
  } finally {
    resetLoading.value = false;
  }
}

async function unlock(row: AccountInfo) {
  const confirmed = await useConfirmAction({
    title: "解锁管理员",
    message: `确认解除 ${row.username} 的登录锁定？`,
    successMessage: "账号已解锁",
    action: () => unlockAccount(row.id)
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}

async function toggleStatus(row: AccountInfo) {
  if (!canEditProfile.value) return;
  const nextStatus: UserStatus = row.status === "ACTIVE" ? "DISABLED" : "ACTIVE";
  const confirmed = await useConfirmAction({
    title: "切换管理员状态",
    message: `确认${nextStatus === "ACTIVE" ? "启用" : "禁用"}该管理员？`,
    successMessage: "操作成功",
    action: () => toggleAccountStatus({ id: row.id, status: nextStatus })
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}

async function removeAccount(row: AccountInfo) {
  const confirmed = await useConfirmAction({
    title: "删除管理员",
    message: "删除管理员信息后将不可恢复，是否确认删除？",
    successMessage: "删除成功",
    action: () => deleteAccount(row.id)
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}
</script>
