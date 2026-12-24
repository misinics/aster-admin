<template>
  <div class="space-y-3">
    <div class="flex items-center justify-between rounded-lg border bg-card px-4 py-3 shadow-xs">
      <div>
        <h2 class="text-base font-semibold">缓存管理</h2>
        <p class="mt-0.5 text-xs text-muted-foreground">Redis 摘要和安全前缀统计</p>
      </div>
      <Button variant="outline" size="sm" :disabled="loading" @click="load">
        <RefreshCw :class="['size-4', loading && 'animate-spin']" />
        刷新
      </Button>
    </div>

    <section class="rounded-lg border bg-card p-4 shadow-xs">
      <div class="grid gap-3 md:grid-cols-4">
        <div>
          <div class="text-xs text-muted-foreground">Redis 状态</div>
          <Badge class="mt-2" :variant="cache?.redis.status === 'up' ? 'success' : 'destructive'">
            {{ cache?.redis.status || "-" }}
          </Badge>
        </div>
        <div>
          <div class="text-xs text-muted-foreground">DB Key 数</div>
          <div class="mt-2 text-lg font-semibold">{{ cache?.redis.dbSize ?? "-" }}</div>
        </div>
        <div>
          <div class="text-xs text-muted-foreground">内存占用</div>
          <div class="mt-2 text-lg font-semibold">{{ cache?.redis.usedMemory || "-" }}</div>
        </div>
        <div>
          <div class="text-xs text-muted-foreground">连接数</div>
          <div class="mt-2 text-lg font-semibold">{{ cache?.redis.connectedClients || "-" }}</div>
        </div>
      </div>
    </section>

    <div class="rounded-lg border bg-card shadow-xs">
      <div class="border-b px-4 py-3 text-sm font-semibold">前缀统计</div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[720px] text-sm">
          <thead>
            <tr class="border-b text-left text-muted-foreground">
              <th class="px-4 py-3 font-medium">名称</th>
              <th class="px-4 py-3 font-medium">Key</th>
              <th class="px-4 py-3 font-medium">Pattern</th>
              <th class="px-4 py-3 text-center font-medium">数量</th>
              <th class="px-4 py-3 text-center font-medium">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="prefix in cache?.prefixes || []" :key="prefix.key" class="border-b last:border-0">
              <td class="px-4 py-3">{{ prefix.label }}</td>
              <td class="px-4 py-3">{{ prefix.key }}</td>
              <td class="px-4 py-3">{{ prefix.pattern }}</td>
              <td class="px-4 py-3 text-center">{{ prefix.count }}</td>
              <td class="px-4 py-3 text-center">
                <AuthButton
                  v-if="prefix.clearable"
                  action="delete"
                  variant="ghost"
                  size="xs"
                  class="text-destructive hover:bg-destructive/10 hover:text-destructive"
                  @click="clearPrefix(prefix.key)"
                >
                  <Trash2 class="size-3.5" />
                  清理
                </AuthButton>
                <span v-else class="text-muted-foreground">-</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { RefreshCw, Trash2 } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AuthButton, useConfirmAction } from "@/shared/admin";
import { clearCachePrefix, getCacheInfo } from "../api/foundation";
import type { CacheInfo } from "../api/types";

const loading = ref(false);
const cache = ref<CacheInfo>();

onMounted(() => {
  void load();
});

async function load() {
  loading.value = true;
  try {
    cache.value = await getCacheInfo();
  } finally {
    loading.value = false;
  }
}

async function clearPrefix(prefix: string) {
  const confirmed = await useConfirmAction({
    title: "清理缓存",
    message: `确认清理 ${prefix} 前缀缓存？`,
    successMessage: "清理完成",
    action: () => clearCachePrefix(prefix)
  });
  if (!confirmed) return;
  toast.success("缓存统计已刷新");
  await load();
}
</script>
