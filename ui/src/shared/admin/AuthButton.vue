<template>
  <Button
    v-if="visible"
    :variant="variant"
    :size="size"
    :disabled="disabled"
    :type="type"
  >
    <slot />
  </Button>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Button, type ButtonVariants } from "@/components/ui/button";
import { useAuthStore } from "@/app/stores/auth";

const props = withDefaults(
  defineProps<{
    action: string;
    routeName?: string;
    variant?: ButtonVariants["variant"];
    size?: ButtonVariants["size"];
    disabled?: boolean;
    type?: "button" | "submit" | "reset";
  }>(),
  {
    variant: "default",
    size: "sm",
    disabled: false,
    type: "button"
  }
);

const route = useRoute();
const authStore = useAuthStore();

const visible = computed(() => authStore.hasButton(props.action, props.routeName || String(route.name || "")));
</script>
