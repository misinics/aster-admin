<template>
  <div class="space-y-3">
    <div class="flex items-center justify-between rounded-lg border bg-card px-4 py-3 shadow-xs">
      <div>
        <h2 class="text-base font-semibold">健康监控</h2>
        <p class="mt-0.5 text-xs text-muted-foreground">后端服务、Postgres、Redis、MinIO 基础状态</p>
      </div>
      <Button variant="outline" size="sm" :disabled="loading" @click="load">
        <RefreshCw :class="['size-4', loading && 'animate-spin']" />
        刷新
      </Button>
    </div>

    <div class="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <section
        v-for="item in cards"
        :key="item.key"
        class="rounded-lg border bg-card p-4 shadow-xs"
      >
        <div class="flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-sm font-semibold">{{ item.label }}</div>
            <div class="mt-1 text-xs text-muted-foreground">{{ item.description }}</div>
          </div>
          <Badge :variant="healthVariant(item.status)">{{ item.status }}</Badge>
        </div>
        <div class="mt-4 text-sm text-muted-foreground">
          <span v-if="item.latencyMs !== undefined">延迟 {{ item.latencyMs }} ms</span>
          <span v-else>{{ item.message || "-" }}</span>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { RefreshCw } from "lucide-vue-next";
import { Badge, type BadgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getHealthInfo } from "../api/foundation";
import type { ComponentHealth, HealthInfo } from "../api/types";

const loading = ref(false);
const health = ref<HealthInfo>();

const cards = computed(() => {
  const app: ComponentHealth = {
    status: health.value?.app.status || "down",
    message: health.value?.app.name ? `运行 ${health.value.app.uptimeSeconds}s` : undefined
  };
  return [
    { key: "app", label: "后端服务", description: "NestJS API", ...app },
    { key: "postgres", label: "Postgres", description: "业务数据库", ...component(health.value?.postgres) },
    { key: "redis", label: "Redis", description: "缓存与验证码", ...component(health.value?.redis) },
    { key: "minio", label: "MinIO", description: "对象存储", ...component(health.value?.minio) }
  ];
});

onMounted(() => {
  void load();
});

async function load() {
  loading.value = true;
  try {
    health.value = await getHealthInfo();
  } finally {
    loading.value = false;
  }
}

function healthVariant(status?: string): BadgeVariants["variant"] {
  if (status === "up") return "success";
  if (status === "skipped") return "secondary";
  return "destructive";
}

function component(value?: ComponentHealth): ComponentHealth {
  return value ?? { status: "down" };
}
</script>
