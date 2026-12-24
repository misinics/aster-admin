<template>
  <div class="fm-admin-root">
    <div class="relative flex h-dvh">
      <AppSidebar v-if="globalStore.layoutMode === 'sidebar'" class="hidden lg:flex" />

      <Sheet v-model:open="mobileMenuOpen">
        <SheetContent
          :class="[
            'fm-sidebar-sheet w-[min(280px,calc(100vw-16px))] border-sidebar-border bg-sidebar p-0',
            globalStore.sidebarTheme === 'dark' && 'is-dark'
          ]"
          side="left"
        >
          <AppSidebar embedded @navigate="mobileMenuOpen = false" />
        </SheetContent>
      </Sheet>

      <div class="flex min-w-0 flex-1 flex-col">
        <AppHeader @open-menu="mobileMenuOpen = true" />
        <AppTopMenu v-if="globalStore.layoutMode === 'top'" />
        <AppTabs />

        <main class="fm-main-grid min-h-0 min-w-0 flex-1 overflow-y-auto px-4 py-4 lg:px-6 lg:py-5">
          <RouterView v-slot="{ Component, route }">
            <Transition name="fm-route-switch" mode="out-in">
              <component :is="Component" :key="route.fullPath" />
            </Transition>
          </RouterView>
        </main>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { RouterView } from "vue-router";
import { useGlobalStore } from "@/app/stores/global";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import AppHeader from "./AppHeader.vue";
import AppSidebar from "./AppSidebar.vue";
import AppTabs from "./AppTabs.vue";
import AppTopMenu from "./AppTopMenu.vue";

const mobileMenuOpen = ref(false);
const globalStore = useGlobalStore();
</script>
