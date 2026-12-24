<template>
  <main class="login-page">
    <div class="login-theme-color">
      <ThemeColorPicker />
    </div>

    <AnimatedCharacters
      :title="appTitle"
      :mode="focusMode"
      :account-length="form.phone.length"
      :password-length="form.password.length"
    />

    <section class="login-panel-wrap">
      <div class="login-panel">
        <div class="login-brand-row">
          <div class="login-brand-mark">
            <ShieldCheck class="size-5" />
          </div>
          <div>
            <p class="login-brand-name">{{ appTitle }}</p>
            <span>运营管理后台</span>
          </div>
        </div>

        <div class="login-heading">
          <p>手机号登录</p>
          <h1>欢迎回来</h1>
        </div>

        <form class="login-form" @submit.prevent="handleSubmit">
          <label class="login-field">
            <div class="login-field-label-row">
              <span>手机号</span>
              <button class="login-forgot-link" type="button" @click="forgotOpen = true">忘记密码</button>
            </div>
            <div class="login-input-wrap">
              <UserRound class="size-4" />
              <input
                :value="form.phone"
                type="tel"
                autocomplete="tel"
                inputmode="tel"
                maxlength="11"
                placeholder="请输入手机号"
                @input="handlePhoneInput"
                @focus="focusMode = 'account'"
                @blur="focusMode = 'idle'"
              />
            </div>
          </label>

          <label class="login-field">
            <span>密码</span>
            <div class="login-input-wrap">
              <LockKeyhole class="size-4" />
              <input
                v-model="form.password"
                :type="passwordVisible ? 'text' : 'password'"
                autocomplete="current-password"
                placeholder="请输入密码"
                @focus="focusMode = passwordVisible ? 'visible' : 'password'"
                @blur="focusMode = 'idle'"
              />
              <button class="login-eye-btn" type="button" @click="togglePasswordVisible">
                <EyeOff v-if="passwordVisible" class="size-4" />
                <Eye v-else class="size-4" />
                <span class="sr-only">{{ passwordVisible ? "隐藏密码" : "显示密码" }}</span>
              </button>
            </div>
          </label>

          <label class="login-field">
            <span>验证码</span>
            <div class="login-captcha-row">
              <div class="login-input-wrap">
                <ShieldCheck class="size-4" />
                <input
                  v-model.trim="form.captchaCode"
                  autocomplete="off"
                  inputmode="text"
                  maxlength="6"
                  placeholder="请输入验证码"
                  @focus="focusMode = 'account'"
                  @blur="focusMode = 'idle'"
                />
              </div>
              <button class="login-captcha-img" type="button" :disabled="captchaLoading" @click="refreshCaptcha">
                <Loader2 v-if="captchaLoading" class="size-4 animate-spin" />
                <img v-else-if="captchaImage" :src="captchaImage" alt="验证码" />
                <span v-else>刷新</span>
              </button>
            </div>
          </label>

          <p v-if="errorMessage" class="login-error">{{ errorMessage }}</p>

          <Button class="login-submit" type="submit" size="lg" :disabled="submitting">
            <Loader2 v-if="submitting" class="size-4 animate-spin" />
            <LogIn v-else class="size-4" />
            <span>{{ submitting ? "登录中" : "登录" }}</span>
          </Button>
        </form>
      </div>
    </section>

    <ForgotPasswordDialog v-model:open="forgotOpen" />
  </main>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from "vue";
import { toast } from "vue-sonner";
import { useRoute, useRouter } from "vue-router";
import { Eye, EyeOff, Loader2, LockKeyhole, LogIn, ShieldCheck, UserRound } from "lucide-vue-next";
import { initDynamicRoutes } from "@/app/router/dynamic";
import { HOME_PATH } from "@/app/router/static";
import { getCaptcha } from "@/app/api/authorization";
import { useAuthStore } from "@/app/stores/auth";
import { Button } from "@/components/ui/button";
import ThemeColorPicker from "@/shared/layout/ThemeColorPicker.vue";
import AnimatedCharacters from "./components/AnimatedCharacters.vue";
import ForgotPasswordDialog from "./components/ForgotPasswordDialog.vue";

type FocusMode = "idle" | "account" | "password" | "visible";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const appTitle = computed(() => import.meta.env.VITE_GLOB_APP_TITLE || "Aster Admin");
const form = reactive({
  phone: "",
  password: "",
  captchaId: "",
  captchaCode: ""
});
const focusMode = ref<FocusMode>("idle");
const passwordVisible = ref(false);
const submitting = ref(false);
const captchaLoading = ref(false);
const captchaImage = ref("");
const errorMessage = ref("");
const forgotOpen = ref(false);

function togglePasswordVisible() {
  passwordVisible.value = !passwordVisible.value;
  focusMode.value = passwordVisible.value ? "visible" : "password";
}

function handlePhoneInput(event: Event) {
  const input = event.target as HTMLInputElement;
  form.phone = input.value.replace(/\D/g, "").slice(0, 11);
  input.value = form.phone;
}

function validateForm() {
  if (!form.phone) return "请输入手机号";
  if (!/^1[3-9]\d{9}$/.test(form.phone)) return "请输入正确的手机号";
  if (!form.password) return "请输入密码";
  if (form.password.length < 6) return "密码至少 6 位";
  if (!form.captchaId) return "验证码加载失败，请刷新验证码";
  if (!form.captchaCode) return "请输入验证码";
  return "";
}

function resolveRedirectPath() {
  const value = route.query.redirect;
  const redirect = Array.isArray(value) ? value[0] : value;
  if (!redirect || typeof redirect !== "string") return HOME_PATH;
  return redirect.startsWith("/") ? redirect : HOME_PATH;
}

async function handleSubmit() {
  errorMessage.value = validateForm();
  if (errorMessage.value) return;

  submitting.value = true;
  try {
    await authStore.loginWithPassword({
      phone: form.phone,
      password: form.password,
      captchaId: form.captchaId,
      captchaCode: form.captchaCode
    });
    await initDynamicRoutes(router, true);
    toast.success("登录成功");
    await router.replace(resolveRedirectPath());
  } catch (error) {
    errorMessage.value = resolveErrorMessage(error);
    await refreshCaptcha();
  } finally {
    submitting.value = false;
  }
}

function resolveErrorMessage(error: unknown) {
  if (typeof error === "object" && error) {
    const payload = error as { message?: unknown; msg?: unknown };
    if (typeof payload.message === "string") return payload.message;
    if (typeof payload.msg === "string") return payload.msg;
  }
  return "登录失败，请检查手机号、密码或验证码";
}

async function refreshCaptcha() {
  captchaLoading.value = true;
  try {
    const captcha = await getCaptcha();
    form.captchaId = captcha.captchaId;
    form.captchaCode = "";
    captchaImage.value = captcha.image;
  } catch {
    form.captchaId = "";
    captchaImage.value = "";
  } finally {
    captchaLoading.value = false;
  }
}

onMounted(() => {
  void refreshCaptcha();
});
</script>

<style scoped>
.login-page {
  position: relative;
  min-height: 100dvh;
  display: grid;
  grid-template-columns: minmax(0, 1.08fr) minmax(440px, 0.92fr);
  overflow: hidden;
  background: var(--background);
  color: var(--foreground);
}

.login-theme-color {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 30;
}

.login-panel-wrap {
  min-height: 100dvh;
  display: grid;
  align-items: center;
  overflow-y: auto;
  padding: clamp(1.5rem, 4vw, 4.5rem);
  background:
    radial-gradient(circle at 100% 0%, color-mix(in oklch, var(--primary), transparent 94%), transparent 28rem), var(--background);
}

.login-panel {
  width: min(100%, 27rem);
  justify-self: center;
  padding: clamp(0.5rem, 2vw, 1rem);
}

.login-brand-row {
  display: none;
  align-items: center;
  gap: 0.85rem;
  margin-bottom: 2.2rem;
}

.login-brand-mark {
  width: 2.75rem;
  height: 2.75rem;
  display: grid;
  place-items: center;
  border-radius: var(--radius);
  background: var(--primary);
  color: var(--primary-foreground);
  box-shadow: 0 0.9rem 1.8rem color-mix(in oklch, var(--primary), transparent 76%);
}

.login-brand-row p,
.login-brand-row span,
.login-heading p,
.login-heading h1 {
  margin: 0;
}

.login-brand-name {
  font-size: 0.96rem;
  font-weight: 700;
}

.login-brand-row span {
  display: block;
  margin-top: 0.15rem;
  font-size: 0.78rem;
  color: var(--muted-foreground);
}

.login-heading {
  margin-bottom: 2rem;
  text-align: center;
}

.login-heading p {
  margin-bottom: 0.65rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--primary);
}

.login-heading h1 {
  font-size: clamp(2rem, 4vw, 2.55rem);
  line-height: 1.08;
  letter-spacing: -0.035em;
}

.login-form {
  display: grid;
  gap: 0.95rem;
}

.login-field {
  display: grid;
  gap: 0.5rem;
}

.login-field > span,
.login-field-label-row {
  font-size: 0.86rem;
  font-weight: 600;
}

.login-field-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
}

.login-forgot-link {
  border: 0;
  background: transparent;
  color: var(--primary);
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
}

.login-forgot-link:hover {
  text-decoration: underline;
}

.login-input-wrap {
  min-height: 3.15rem;
  display: flex;
  align-items: center;
  gap: 0.7rem;
  padding: 0 1rem;
  border: 1px solid var(--input);
  border-radius: 999px;
  background: color-mix(in oklch, var(--background), var(--muted) 24%);
  color: var(--muted-foreground);
  transition:
    border-color 160ms ease,
    box-shadow 160ms ease,
    background 160ms ease;
}

.login-input-wrap:focus-within {
  border-color: var(--ring);
  background: var(--background);
  box-shadow: 0 0 0 3px color-mix(in oklch, var(--ring), transparent 72%);
}

.login-input-wrap input {
  min-width: 0;
  flex: 1;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--foreground);
  font: inherit;
}

.login-input-wrap input::placeholder {
  color: var(--muted-foreground);
}

.login-eye-btn {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--muted-foreground);
}

.login-eye-btn:hover {
  background: var(--accent);
  color: var(--accent-foreground);
}

.login-captcha-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 8rem;
  gap: 0.75rem;
}

.login-captcha-img {
  height: 3.15rem;
  display: grid;
  place-items: center;
  overflow: hidden;
  border: 1px solid var(--input);
  border-radius: 999px;
  background: var(--background);
  color: var(--muted-foreground);
  cursor: pointer;
}

.login-captcha-img:disabled {
  cursor: wait;
  opacity: 0.72;
}

.login-captcha-img img {
  width: calc(100% - 1rem);
  height: calc(100% - 0.55rem);
  object-fit: contain;
}

.login-error {
  min-height: 1.25rem;
  margin: -0.2rem 0 0;
  color: var(--destructive);
  font-size: 0.82rem;
}

.login-submit {
  width: 100%;
  height: 3.15rem;
  margin-top: 0.5rem;
  border-radius: 999px;
  box-shadow: 0 1rem 2rem color-mix(in oklch, var(--primary), transparent 78%);
}

@media (max-width: 960px) {
  .login-page {
    grid-template-columns: 1fr;
  }

  .login-panel-wrap {
    min-height: 100dvh;
  }

  .login-brand-row {
    display: flex;
  }
}

@media (max-width: 620px) {
  .login-panel-wrap {
    min-height: 100dvh;
  }

  .login-panel {
    padding: 0;
  }

  .login-captcha-row {
    grid-template-columns: minmax(0, 1fr) minmax(7.5rem, 38%);
    gap: 0.5rem;
  }

  .login-captcha-img {
    min-width: 0;
  }
}
</style>
