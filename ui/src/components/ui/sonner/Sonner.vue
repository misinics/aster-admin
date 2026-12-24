<script lang="ts" setup>
import type { ToasterProps } from "vue-sonner"
import { reactiveOmit } from "@vueuse/core"
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon, XIcon } from "lucide-vue-next"
import { Toaster as Sonner } from "vue-sonner"

const props = defineProps<ToasterProps>()
const delegatedProps = reactiveOmit(props, "toastOptions")
</script>

<template>
  <Sonner
    class="toaster group"
    :toast-options="{
      classes: {
        toast: 'group toast min-h-12 rounded-lg border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-[0_18px_48px_rgb(15_23_42_/_0.16)]',
        success: 'border-success/25 bg-success-soft text-foreground [&_[data-icon]]:text-success',
        error: 'border-destructive/25 bg-[color-mix(in_oklch,var(--destructive),white_92%)] text-foreground [&_[data-icon]]:text-destructive',
        warning: 'border-warning/30 bg-warning-soft text-foreground [&_[data-icon]]:text-warning',
        info: 'border-info/25 bg-info-soft text-foreground [&_[data-icon]]:text-info',
        description: 'text-muted-foreground',
        actionButton:
          'bg-primary text-primary-foreground',
        cancelButton:
          'bg-muted text-muted-foreground',
      },
    }"
    v-bind="delegatedProps"
  >
    <template #success-icon>
      <CircleCheckIcon class="size-4" />
    </template>
    <template #info-icon>
      <InfoIcon class="size-4" />
    </template>
    <template #warning-icon>
      <TriangleAlertIcon class="size-4" />
    </template>
    <template #error-icon>
      <OctagonXIcon class="size-4" />
    </template>
    <template #loading-icon>
      <div>
        <Loader2Icon class="size-4 animate-spin" />
      </div>
    </template>
    <template #close-icon>
      <XIcon class="size-4" />
    </template>
  </Sonner>
</template>
