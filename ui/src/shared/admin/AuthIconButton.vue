<template>
  <Tooltip v-if="visible">
    <TooltipTrigger as-child>
      <Button
        v-bind="$attrs"
        :variant="variant"
        size="icon-sm"
        :disabled="disabled"
        :type="type"
        :class="
          cn(
            'size-7',
            destructive && 'text-destructive hover:bg-destructive/10 hover:text-destructive',
            props.class
          )
        "
      >
        <slot />
      </Button>
    </TooltipTrigger>
    <TooltipContent :side-offset="6">{{ tooltip }}</TooltipContent>
  </Tooltip>
</template>

<script setup lang="ts">
import type { HTMLAttributes } from "vue";
import { computed } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "@/app/stores/auth";
import { Button, type ButtonVariants } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

defineOptions({
  inheritAttrs: false
});

const props = withDefaults(
  defineProps<{
    action: string;
    tooltip: string;
    routeName?: string;
    variant?: ButtonVariants["variant"];
    disabled?: boolean;
    destructive?: boolean;
    type?: "button" | "submit" | "reset";
    class?: HTMLAttributes["class"];
  }>(),
  {
    variant: "ghost",
    disabled: false,
    destructive: false,
    type: "button"
  }
);

const route = useRoute();
const authStore = useAuthStore();

const visible = computed(() =>
  authStore.hasButton(props.action, props.routeName || String(route.name || ""))
);
</script>
