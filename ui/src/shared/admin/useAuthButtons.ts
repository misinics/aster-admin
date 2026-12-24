import { computed } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "@/app/stores/auth";

export function useAuthButtons(routeName?: string) {
  const route = useRoute();
  const authStore = useAuthStore();

  const buttons = computed(() => {
    const name = routeName || String(route.name || authStore.routeName);
    return authStore.authButtonList[name] ?? [];
  });

  const BUTTONS = computed(() =>
    buttons.value.reduce<Record<string, boolean>>((result, action) => {
      result[action] = true;
      return result;
    }, {})
  );

  function hasButton(action: string) {
    return authStore.hasButton(action, routeName || String(route.name || ""));
  }

  return {
    buttons,
    BUTTONS,
    hasButton
  };
}
