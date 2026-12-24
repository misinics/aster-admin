import { defineStore } from "pinia";
import { computed, ref } from "vue";
import {
  getMiniappProfile,
  loginByWxCode,
  logoutMiniapp,
  refreshMiniappToken,
  type MiniappUser,
} from "@/api/auth";

export const useAuthStore = defineStore(
  "auth",
  () => {
    const accessToken = ref("");
    const refreshToken = ref("");
    const user = ref<MiniappUser | null>(null);
    const loading = ref(false);

    const loggedIn = computed(() => Boolean(accessToken.value && user.value));

    function setSession(payload: {
      accessToken: string;
      refreshToken: string;
      user?: MiniappUser | null;
    }) {
      accessToken.value = payload.accessToken;
      refreshToken.value = payload.refreshToken;
      if (payload.user !== undefined) {
        user.value = payload.user;
      }
    }

    function clearSession() {
      accessToken.value = "";
      refreshToken.value = "";
      user.value = null;
    }

    async function bootstrap() {
      if (!accessToken.value) return;
      try {
        user.value = await getMiniappProfile();
      } catch {
        clearSession();
      }
    }

    async function login() {
      loading.value = true;
      try {
        const { code } = await uni.login({ provider: "weixin" });
        const result = await loginByWxCode({ code });
        setSession(result);
        return result;
      } finally {
        loading.value = false;
      }
    }

    async function refresh() {
      if (!refreshToken.value) {
        clearSession();
        return "";
      }
      const result = await refreshMiniappToken(refreshToken.value);
      setSession({ ...result, user: user.value });
      return result.accessToken;
    }

    async function logout() {
      try {
        if (accessToken.value) {
          await logoutMiniapp();
        }
      } finally {
        clearSession();
      }
    }

    return {
      accessToken,
      refreshToken,
      user,
      loading,
      loggedIn,
      bootstrap,
      login,
      refresh,
      logout,
      clearSession,
      setSession,
    };
  },
  {
    persist: true,
  },
);
