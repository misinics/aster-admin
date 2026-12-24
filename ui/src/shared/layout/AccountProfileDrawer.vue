<template>
  <Sheet :open="open" @update:open="value => emit('update:open', value)">
    <SheetContent
      class="w-[min(460px,calc(100vw-16px))] overflow-y-auto border-l border-border/80 bg-background p-0 sm:max-w-[460px]"
      side="right"
    >
      <div
        class="border-b border-border/70 bg-[linear-gradient(135deg,color-mix(in_oklch,var(--panel),var(--signal-soft)_48%),var(--background))] px-5 pb-5 pt-6"
      >
        <SheetHeader class="pr-8">
          <SheetTitle>个人中心</SheetTitle>
          <SheetDescription>{{ displayName }}</SheetDescription>
        </SheetHeader>

        <div class="mt-5 flex items-center gap-3">
          <Avatar class="size-16 border border-white/70 shadow-[0_16px_30px_rgb(15_23_42_/_0.14)]">
            <AvatarImage v-if="profileForm.avatar" :src="profileForm.avatar" />
            <AvatarFallback class="bg-primary text-xl font-bold text-primary-foreground">
              {{ avatarFallback }}
            </AvatarFallback>
          </Avatar>
          <div class="min-w-0">
            <div class="truncate text-lg font-semibold leading-6 text-foreground">{{ displayName }}</div>
            <div class="mt-1 flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
              <AtSign class="size-3.5 shrink-0" />
              <span class="truncate">{{ formatEmpty(userInfo.username) }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="px-5 py-5">
        <Tabs v-model="activeTab" class="w-full">
          <TabsList class="grid w-full grid-cols-2">
            <TabsTrigger value="profile">资料</TabsTrigger>
            <TabsTrigger value="password">密码</TabsTrigger>
          </TabsList>

          <TabsContent value="profile" class="mt-4 space-y-4">
            <AdminConfigForm
              ref="profileFormRef"
              v-model="profileForm"
              :fields="profileFields"
              :columns="1"
              :disabled="profileLoading"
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
                        <span
                          class="absolute bottom-0 right-0 grid size-7 place-items-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-sm"
                        >
                          <Camera class="size-3.5" />
                        </span>
                      </div>
                    </template>
                  </UploadImg>

                  <div class="min-w-0 space-y-1">
                    <p class="text-sm font-medium text-foreground">上传个人头像</p>
                    <p class="text-xs leading-5 text-muted-foreground">点击头像选择图片，支持 JPG、PNG、GIF，文件不超过 5MB。</p>
                  </div>
                </div>
              </template>
            </AdminConfigForm>

            <div class="flex flex-wrap gap-2">
              <Button :disabled="profileLoading" @click="submitProfile">
                <Loader2 v-if="profileLoading" class="size-4 animate-spin" />
                保存资料
              </Button>
              <Button variant="outline" :disabled="logoutAllLoading" @click="handleLogoutAll">
                <ShieldX class="size-4" />
                退出所有会话
              </Button>
            </div>

            <section class="rounded-lg border bg-card/78 p-4 shadow-[var(--shadow-xs)]">
              <div class="mb-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-2 text-sm font-semibold">
                  <ShieldCheck class="size-4 text-primary" />
                  <span>权限标签</span>
                </div>
                <Badge variant="info">{{ permissions.length }} 项</Badge>
              </div>

              <div v-if="permissions.length" class="flex flex-wrap gap-2">
                <Badge
                  v-for="permission in permissions"
                  :key="permission"
                  variant="secondary"
                  class="max-w-full rounded-md px-2.5"
                >
                  <span class="truncate">{{ permission }}</span>
                </Badge>
              </div>
              <div v-else class="rounded-md border border-dashed bg-muted/35 px-3 py-4 text-center text-sm text-muted-foreground">
                暂无权限标签
              </div>
            </section>
          </TabsContent>

          <TabsContent value="password" class="mt-4 space-y-4">
            <AdminConfigForm
              ref="passwordFormRef"
              v-model="passwordForm"
              :fields="passwordFields"
              :columns="1"
              :disabled="passwordLoading"
            />
            <Button :disabled="passwordLoading" @click="submitPassword">
              <Loader2 v-if="passwordLoading" class="size-4 animate-spin" />
              修改密码
            </Button>
          </TabsContent>
        </Tabs>
      </div>
    </SheetContent>
  </Sheet>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { useRouter } from "vue-router";
import { AtSign, Camera, Loader2, ShieldCheck, ShieldX } from "lucide-vue-next";
import { changePassword, logoutAll, updateProfile } from "@/app/api/authorization";
import { useAuthStore } from "@/app/stores/auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AdminConfigForm, type AdminFormField } from "@/shared/admin";
import { requestAdminConfirm } from "@/shared/admin/confirm";
import { UploadImg } from "@/shared/upload";
import { formatEmpty, getAvatarFallback, getUserDisplayName } from "./user-display";

interface ConfigFormExpose {
  validate: () => Promise<boolean>;
}

interface ProfileForm {
  nickname: string;
  phone: string;
  avatar: string;
}

interface PasswordForm {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  "update:open": [boolean];
}>();

const authStore = useAuthStore();
const router = useRouter();
const userInfo = computed(() => authStore.userInfo);
const activeTab = ref("profile");
const profileLoading = ref(false);
const passwordLoading = ref(false);
const logoutAllLoading = ref(false);
const profileFormRef = ref<ConfigFormExpose>();
const passwordFormRef = ref<ConfigFormExpose>();
const profileForm = ref<ProfileForm>({ nickname: "", phone: "", avatar: "" });
const passwordForm = ref<PasswordForm>({ oldPassword: "", newPassword: "", confirmPassword: "" });

const displayName = computed(() => getUserDisplayName(userInfo.value));
const avatarFallback = computed(() => getAvatarFallback(userInfo.value));
const permissions = computed(() => [...new Set(userInfo.value.permissionList ?? [])]);

const profileFields = computed<AdminFormField<ProfileForm>[]>(() => [
  {
    prop: "nickname",
    label: "昵称",
    required: true,
    requiredMessage: "昵称不能为空"
  },
  {
    prop: "phone",
    label: "手机号码",
    required: true,
    requiredMessage: "手机号码不能为空",
    rules: [
      {
        pattern: /^1[3-9]\d{9}$/,
        message: "请输入正确的手机号"
      }
    ]
  },
  {
    prop: "avatar",
    label: "头像",
    type: "custom"
  }
]);

const passwordFields = computed<AdminFormField<PasswordForm>[]>(() => [
  {
    prop: "oldPassword",
    label: "当前密码",
    type: "password",
    required: true,
    requiredMessage: "当前密码不能为空"
  },
  {
    prop: "newPassword",
    label: "新密码",
    type: "password",
    required: true,
    requiredMessage: "新密码不能为空",
    rules: [
      {
        validator: value => String(value || "").length >= 8 || "新密码不能少于 8 位"
      }
    ]
  },
  {
    prop: "confirmPassword",
    label: "确认密码",
    type: "password",
    required: true,
    requiredMessage: "请再次输入新密码",
    rules: [
      {
        validator: (value, model) => value === model.newPassword || "两次输入的新密码不一致"
      }
    ]
  }
]);

watch(
  userInfo,
  value => {
    profileForm.value = {
      nickname: value.nickname || "",
      phone: value.phone || "",
      avatar: value.avatar || ""
    };
  },
  { immediate: true }
);

async function submitProfile() {
  const valid = await profileFormRef.value?.validate();
  if (!valid) return;

  profileLoading.value = true;
  try {
    const profile = await updateProfile(profileForm.value);
    authStore.setUserInfo({
      ...authStore.userInfo,
      ...profile,
      permissions: authStore.userInfo.permissions,
      roles: authStore.userInfo.roles
    });
    toast.success("个人资料已更新");
  } finally {
    profileLoading.value = false;
  }
}

async function submitPassword() {
  const valid = await passwordFormRef.value?.validate();
  if (!valid) return;

  passwordLoading.value = true;
  try {
    const result = await changePassword({
      oldPassword: passwordForm.value.oldPassword,
      newPassword: passwordForm.value.newPassword
    });
    passwordForm.value = { oldPassword: "", newPassword: "", confirmPassword: "" };
    toast.success(`密码已修改，已失效 ${result.revokedOtherSessions ?? 0} 个其他会话`);
  } finally {
    passwordLoading.value = false;
  }
}

async function handleLogoutAll() {
  const confirmed = await requestAdminConfirm({
    title: "退出所有会话",
    message: "确认退出当前账号的全部在线会话？当前页面也会返回登录页。",
    confirmText: "退出全部",
    variant: "destructive"
  });
  if (!confirmed) return;

  logoutAllLoading.value = true;
  try {
    await logoutAll();
    authStore.clearSession();
    await router.replace("/login");
  } finally {
    logoutAllLoading.value = false;
  }
}
</script>
