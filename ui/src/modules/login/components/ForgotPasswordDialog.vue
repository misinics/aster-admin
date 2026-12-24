<template>
  <Dialog :open="open" @update:open="value => emit('update:open', value)">
    <DialogContent class="w-[min(92vw,440px)]">
      <DialogHeader>
        <DialogTitle>找回密码</DialogTitle>
        <DialogDescription>
          {{ step === 1 ? "输入注册邮箱获取验证码" : "输入验证码并设置新密码" }}
        </DialogDescription>
      </DialogHeader>

      <div class="mt-4 space-y-3">
        <label v-if="step === 1" class="grid gap-2 text-sm">
          <span class="font-medium">邮箱</span>
          <Input v-model.trim="form.email" type="email" placeholder="请输入注册邮箱" />
        </label>

        <template v-else>
          <label class="grid gap-2 text-sm">
            <span class="font-medium">邮箱</span>
            <Input v-model.trim="form.email" type="email" disabled />
          </label>
          <label class="grid gap-2 text-sm">
            <span class="font-medium">验证码</span>
            <Input v-model.trim="form.code" placeholder="请输入邮箱验证码" />
          </label>
          <label class="grid gap-2 text-sm">
            <span class="font-medium">新密码</span>
            <div class="relative">
              <Input
                v-model="form.newPassword"
                :type="passwordVisible ? 'text' : 'password'"
                placeholder="请输入不少于 8 位的新密码"
                class="pr-10"
              />
              <button
                type="button"
                class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                :aria-label="passwordVisible ? '隐藏密码' : '显示密码'"
                @click="passwordVisible = !passwordVisible"
              >
                <EyeOff v-if="passwordVisible" class="size-4" />
                <Eye v-else class="size-4" />
              </button>
            </div>
          </label>
        </template>

        <p v-if="errorMessage" class="text-sm text-destructive">{{ errorMessage }}</p>
      </div>

      <DialogFooter class="mt-2">
        <Button variant="outline" :disabled="loading" @click="emit('update:open', false)">取消</Button>
        <Button :disabled="loading" @click="handleSubmit">
          <Loader2 v-if="loading" class="size-4 animate-spin" />
          {{ step === 1 ? "发送验证码" : "确认重置" }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { reactive, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Eye, EyeOff, Loader2 } from "lucide-vue-next";
import { confirmPasswordReset, requestPasswordReset } from "@/app/api/authorization";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

const props = defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  "update:open": [boolean];
}>();

const step = ref<1 | 2>(1);
const loading = ref(false);
const passwordVisible = ref(false);
const errorMessage = ref("");
const form = reactive({
  email: "",
  code: "",
  newPassword: ""
});

watch(
  () => props.open,
  value => {
    if (!value) return;
    step.value = 1;
    errorMessage.value = "";
    form.email = "";
    form.code = "";
    form.newPassword = "";
    passwordVisible.value = false;
  }
);

function validateEmail() {
  if (!form.email) return "请输入邮箱";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return "请输入正确的邮箱地址";
  return "";
}

async function handleSubmit() {
  errorMessage.value = "";
  if (step.value === 1) {
    errorMessage.value = validateEmail();
    if (errorMessage.value) return;
    loading.value = true;
    try {
      await requestPasswordReset(form.email);
      toast.success("验证码已发送，请查收邮箱");
      step.value = 2;
    } catch (error) {
      errorMessage.value = resolveErrorMessage(error, "发送验证码失败");
    } finally {
      loading.value = false;
    }
    return;
  }

  if (!form.code) {
    errorMessage.value = "请输入验证码";
    return;
  }
  if (!form.newPassword || form.newPassword.length < 8) {
    errorMessage.value = "新密码不能少于 8 位";
    return;
  }

  loading.value = true;
  try {
    await confirmPasswordReset({
      email: form.email,
      code: form.code,
      newPassword: form.newPassword
    });
    toast.success("密码重置成功，请使用新密码登录");
    emit("update:open", false);
  } catch (error) {
    errorMessage.value = resolveErrorMessage(error, "重置密码失败");
  } finally {
    loading.value = false;
  }
}

function resolveErrorMessage(error: unknown, fallback: string) {
  if (!error || typeof error !== "object") return fallback;
  const payload = error as { message?: unknown; msg?: unknown };
  if (typeof payload.message === "string") return payload.message;
  if (typeof payload.msg === "string") return payload.msg;
  return fallback;
}
</script>
