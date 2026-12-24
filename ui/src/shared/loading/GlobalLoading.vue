<template>
  <Teleport to="body">
    <Transition name="global-loading-fade">
      <div
        v-if="loadingStore.visible"
        class="global-loading-overlay"
        role="status"
        aria-live="polite"
        :aria-label="loadingStore.message"
      >
        <div class="global-loading-content">
          <div class="global-loading-orbit" aria-hidden="true">
            <span class="global-loading-ring ring-outer" />
            <span class="global-loading-ring ring-inner" />
            <span class="global-loading-core" />
            <span class="global-loading-dot dot-primary" />
            <span class="global-loading-dot dot-secondary" />
          </div>
          <p class="global-loading-message">{{ loadingStore.message }}</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { useGlobalLoadingStore } from "@/app/stores/loading";

const loadingStore = useGlobalLoadingStore();
</script>

<style scoped>
.global-loading-overlay {
  position: fixed;
  inset: 0;
  z-index: 9998;
  display: grid;
  place-items: center;
  color: var(--foreground);
  background: color-mix(in oklch, var(--background) 86%, transparent);
  backdrop-filter: blur(5px);
}

.global-loading-content {
  display: grid;
  gap: 1.25rem;
  justify-items: center;
}

.global-loading-orbit {
  position: relative;
  width: 92px;
  height: 92px;
  filter: drop-shadow(0 12px 26px color-mix(in oklch, var(--primary) 26%, transparent));
}

.global-loading-ring,
.global-loading-core,
.global-loading-dot {
  position: absolute;
  border-radius: 999px;
}

.global-loading-ring {
  inset: 0;
  border: 1px solid color-mix(in oklch, var(--primary) 24%, transparent);
}

.ring-outer {
  border-top-color: var(--primary);
  border-right-color: color-mix(in oklch, var(--primary) 65%, transparent);
  animation: global-loading-spin 1.15s linear infinite;
}

.ring-inner {
  inset: 14px;
  border-color: color-mix(in oklch, var(--primary) 20%, transparent);
  border-bottom-color: var(--primary);
  animation: global-loading-spin-reverse 1.6s linear infinite;
}

.global-loading-core {
  inset: 30px;
  background: color-mix(in oklch, var(--primary) 16%, var(--background));
  border: 1px solid color-mix(in oklch, var(--primary) 42%, transparent);
  box-shadow:
    inset 0 0 14px color-mix(in oklch, var(--primary) 18%, transparent),
    0 0 20px color-mix(in oklch, var(--primary) 28%, transparent);
  animation: global-loading-pulse 1.4s ease-in-out infinite;
}

.global-loading-dot {
  top: 4px;
  left: 50%;
  width: 7px;
  height: 7px;
  margin-left: -3.5px;
  background: var(--primary);
  box-shadow: 0 0 12px var(--primary);
  transform-origin: 3.5px 42px;
}

.dot-primary {
  animation: global-loading-spin 1.15s linear infinite;
}

.dot-secondary {
  top: 18px;
  width: 5px;
  height: 5px;
  margin-left: -2.5px;
  opacity: 0.7;
  transform-origin: 2.5px 28px;
  animation: global-loading-spin-reverse 1.6s linear infinite;
}

.global-loading-message {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 500;
  color: var(--muted-foreground);
  letter-spacing: 0.02em;
}

.global-loading-fade-enter-active,
.global-loading-fade-leave-active {
  transition: opacity 180ms ease;
}

.global-loading-fade-enter-from,
.global-loading-fade-leave-to {
  opacity: 0;
}

@keyframes global-loading-spin {
  to { transform: rotate(360deg); }
}

@keyframes global-loading-spin-reverse {
  to { transform: rotate(-360deg); }
}

@keyframes global-loading-pulse {
  50% { transform: scale(0.82); opacity: 0.72; }
}

@media (prefers-reduced-motion: reduce) {
  .ring-outer,
  .ring-inner,
  .global-loading-core,
  .global-loading-dot {
    animation: none;
  }
}
</style>
