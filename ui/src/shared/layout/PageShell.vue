<template>
  <section class="space-y-6">
    <div class="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div class="min-w-0 space-y-1">
        <p v-if="eyebrow" class="text-xs font-medium text-muted-foreground">
          {{ eyebrow }}
        </p>
        <h1 class="truncate text-2xl font-bold tracking-tight text-foreground">
          {{ title }}
        </h1>
        <p v-if="description" class="max-w-3xl text-sm text-muted-foreground">
          {{ description }}
        </p>
      </div>

      <div v-if="$slots.actions" class="flex shrink-0 flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>

    <slot name="signals" />

    <slot />
  </section>
</template>

<script setup lang="ts">
defineProps<{
  title: string;
  description?: string;
  eyebrow?: string;
}>();
</script>
