<template>
  <PageShell
    eyebrow="Route Pending"
    :title="title"
    :description="`菜单已接入动态路由，${title} 的业务页面还没有迁移到新框架。`"
  >
    <template #signals>
      <div class="fm-signal-strip" aria-label="路由接入状态">
        <div class="fm-signal-chip">
          <div class="fm-signal-label">
            <Route class="size-4" />
            Route path
          </div>
          <div class="fm-signal-value">{{ route.path }}</div>
        </div>
        <div class="fm-signal-chip">
          <div class="fm-signal-label">
            <Component class="size-4" />
            Component
          </div>
          <div class="fm-signal-value">{{ componentName }}</div>
        </div>
      </div>
    </template>

    <section class="fm-card p-4">
      <div class="flex min-h-[260px] items-center justify-center rounded-[var(--radius)] border border-dashed bg-background">
        <div class="max-w-md text-center">
          <div class="mx-auto flex size-10 items-center justify-center rounded-[var(--radius)] bg-primary/10 text-primary">
            <Route class="size-5" />
          </div>
          <h2 class="mt-3 text-sm font-semibold">等待迁移业务页面</h2>
          <p class="mt-2 text-sm leading-6 text-muted-foreground">
            当前菜单来自授权接口，框架路由已经可用。后续迁移真实页面时只需要把后端 component 映射到新模块组件。
          </p>
        </div>
      </div>
    </section>
  </PageShell>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute } from "vue-router";
import { Component, Route } from "lucide-vue-next";
import PageShell from "./PageShell.vue";

const route = useRoute();

const title = computed(() => String(route.meta.title ?? "未迁移页面"));
const componentName = computed(() => String(route.meta.componentPath ?? "placeholder"));
</script>
