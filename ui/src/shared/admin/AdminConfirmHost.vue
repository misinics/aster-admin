<template>
  <Teleport to="body">
    <Transition name="fm-confirm">
      <div
        v-if="state"
        class="fixed inset-0 z-[120] flex items-center justify-center bg-foreground/20 px-4 py-6 backdrop-blur-[2px]"
        @click.self="close(false)"
        @keydown.esc.prevent="close(false)"
      >
        <section
          ref="panelRef"
          role="alertdialog"
          aria-modal="true"
          :aria-label="state.title"
          tabindex="-1"
          class="w-full max-w-[420px] overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-[0_24px_70px_rgb(15_23_42_/_0.24)] outline-none"
        >
          <div class="flex gap-3 border-b border-border bg-surface px-5 py-4">
            <div
              class="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border"
              :class="
                isDestructive
                  ? 'border-destructive/25 bg-destructive/10 text-destructive'
                  : 'border-primary/20 bg-primary/10 text-primary'
              "
            >
              <component :is="iconComponent" class="size-4" />
            </div>
            <div class="min-w-0">
              <h2 class="text-sm font-semibold leading-6 text-foreground">{{ state.title }}</h2>
              <p class="mt-1 text-sm leading-6 text-muted-foreground">{{ state.message }}</p>
            </div>
          </div>

          <div class="flex justify-end gap-2 bg-popover px-5 py-3">
            <Button variant="outline" size="sm" @click.stop.prevent="close(false)">
              {{ state.cancelText }}
            </Button>
            <Button :variant="isDestructive ? 'destructive' : 'default'" size="sm" @click.stop.prevent="close(true)">
              {{ state.confirmText }}
            </Button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { InfoIcon, TriangleAlertIcon } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { adminConfirmState, resolveAdminConfirm } from "./confirm";

const state = adminConfirmState;
const panelRef = ref<HTMLElement>();
const isDestructive = computed(() => state.value?.variant === "destructive");
const iconComponent = computed(() => (isDestructive.value ? TriangleAlertIcon : InfoIcon));

watch(state, async value => {
  if (!value) return;
  await nextTick();
  panelRef.value?.focus();
});

function close(confirmed: boolean) {
  resolveAdminConfirm(confirmed);
}
</script>
