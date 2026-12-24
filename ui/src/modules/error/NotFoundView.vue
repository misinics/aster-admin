<template>
  <main class="relative isolate grid min-h-dvh place-items-center overflow-hidden bg-shell p-4 text-foreground">
    <div class="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_8%,color-mix(in_oklch,var(--warning),transparent_82%),transparent_28%),radial-gradient(circle_at_84%_18%,color-mix(in_oklch,var(--signal),transparent_88%),transparent_30%)]" />
    <div class="grid w-full max-w-5xl items-center gap-6 rounded-xl border bg-card/92 p-5 shadow-[0_28px_80px_rgb(15_23_42_/_0.16)] backdrop-blur lg:grid-cols-[0.9fr_1.1fr] lg:p-8">
      <div class="min-w-0">
        <div class="inline-flex items-center gap-2 rounded-md border border-warning/30 bg-warning-soft px-2.5 py-1 text-xs font-medium text-warning">
          <FileQuestion class="size-3.5" />
          404
        </div>
        <h1 class="mt-5 text-[34px] font-semibold leading-[1.12] tracking-normal text-foreground max-sm:text-3xl">
          页面没有找到
        </h1>
        <p class="mt-4 max-w-md text-sm leading-7 text-muted-foreground">
          当前地址没有匹配到可访问页面。你可以返回工作台重新进入。
        </p>

        <div class="mt-6">
          <Button @click="router.replace(HOME_PATH)">
            <Home class="size-4" />
            返回工作台
          </Button>
        </div>
      </div>

      <div class="relative isolate min-h-[320px] overflow-hidden rounded-lg border bg-card shadow-[var(--shadow-sm)]">
        <div class="absolute inset-0 z-0 bg-[radial-gradient(circle_at_50%_45%,color-mix(in_oklch,var(--warning),transparent_86%),transparent_34%),linear-gradient(135deg,color-mix(in_oklch,var(--surface),white_48%),color-mix(in_oklch,var(--signal-soft),white_46%))]" />
        <img
          :src="emptyImage"
          alt="抽象的空状态工作台"
          class="absolute left-1/2 top-1/2 z-10 w-[min(58%,300px)] -translate-x-1/2 -translate-y-1/2 object-contain opacity-90"
        >
        <div class="absolute left-5 top-5 z-20 rounded-lg border bg-white/44 px-4 py-3 text-foreground shadow-[var(--shadow-xs)] backdrop-blur-md">
          <div class="text-xs uppercase tracking-[0.16em] text-muted-foreground">ROUTE LOST</div>
          <div class="mt-1 text-sm font-semibold">No matching page</div>
        </div>
      </div>
    </div>
  </main>
</template>

<script setup lang="ts">
import { useRouter } from "vue-router";
import { FileQuestion, Home } from "lucide-vue-next";
import { HOME_PATH } from "@/app/router/static";
import { Button } from "@/components/ui/button";
import emptyImage from "@/assets/hero.png";

const router = useRouter();
</script>
