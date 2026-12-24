<template>
  <TooltipProvider>
    <RouterView />
    <GlobalLoading />
    <CheckUpdates />
    <AdminConfirmHost />
    <Toaster position="top-right" />
  </TooltipProvider>
</template>

<script setup lang="ts">
import { RouterView } from "vue-router";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import AdminConfirmHost from "@/shared/admin/AdminConfirmHost.vue";
import CheckUpdates from "@/shared/admin/CheckUpdates.vue";
import GlobalLoading from "@/shared/loading/GlobalLoading.vue";
</script>
