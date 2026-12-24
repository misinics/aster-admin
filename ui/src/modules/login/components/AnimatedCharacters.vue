<template>
  <section class="character-stage" aria-hidden="true">
    <div class="stage-grid" />
    <div class="stage-glow stage-glow-top" />
    <div class="stage-glow stage-glow-bottom" />

    <header class="stage-brand">
      <span class="stage-brand-mark">
        <i />
        <i />
        <i />
        <i />
      </span>
      <span>{{ title }}</span>
    </header>

    <div class="character-scene">
      <div class="character-canvas" :class="`is-${mode}`">
        <div class="character-body character-purple" :style="purpleBodyStyle">
          <div class="character-face purple-face">
            <span class="character-eye" :class="{ 'is-closed': purpleBlinking || mode === 'password' }">
              <i :style="purplePupilStyle" />
            </span>
            <span class="character-eye" :class="{ 'is-closed': purpleBlinking || mode === 'password' }">
              <i :style="purplePupilStyle" />
            </span>
          </div>
        </div>

        <div class="character-body character-black" :style="blackBodyStyle">
          <div class="character-face black-face">
            <span class="character-eye character-eye-small" :class="{ 'is-closed': blackBlinking || mode === 'password' }">
              <i :style="commonPupilStyle" />
            </span>
            <span class="character-eye character-eye-small" :class="{ 'is-closed': blackBlinking || mode === 'password' }">
              <i :style="commonPupilStyle" />
            </span>
          </div>
        </div>

        <div class="character-body character-orange" :style="orangeBodyStyle">
          <div class="character-face orange-face">
            <span class="character-dot-eye" :style="commonPupilStyle" />
            <span class="character-dot-eye" :style="commonPupilStyle" />
          </div>
        </div>

        <div class="character-body character-yellow" :style="yellowBodyStyle">
          <div class="character-face yellow-face">
            <span class="character-dot-eye" :style="commonPupilStyle" />
            <span class="character-dot-eye" :style="commonPupilStyle" />
          </div>
          <span class="yellow-mouth" :style="mouthStyle" />
        </div>
      </div>
    </div>

    <footer class="stage-footer">
      <span>统一认证</span>
      <span>权限隔离</span>
      <span>安全审计</span>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

type FocusMode = "idle" | "account" | "password" | "visible";

const props = defineProps<{
  title: string;
  mode: FocusMode;
  accountLength: number;
  passwordLength: number;
}>();

const pointerX = ref(0);
const pointerY = ref(0);
const purpleBlinking = ref(false);
const blackBlinking = ref(false);
const purplePeeking = ref(false);
const timers = new Set<number>();
let peekStartTimer: number | undefined;
let peekEndTimer: number | undefined;

function clamp(min: number, value: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function setTrackedTimeout(callback: () => void, delay: number) {
  const timer = window.setTimeout(() => {
    timers.delete(timer);
    callback();
  }, delay);
  timers.add(timer);
  return timer;
}

function clearTrackedTimeout(timer: number | undefined) {
  if (timer === undefined) return;
  window.clearTimeout(timer);
  timers.delete(timer);
}

function scheduleBlink(target: typeof purpleBlinking) {
  setTrackedTimeout(() => {
    target.value = true;
    setTrackedTimeout(() => {
      target.value = false;
      scheduleBlink(target);
    }, 140);
  }, 2800 + Math.random() * 2600);
}

function schedulePeek() {
  peekStartTimer = setTrackedTimeout(() => {
    purplePeeking.value = true;
    peekEndTimer = setTrackedTimeout(() => {
      purplePeeking.value = false;
      schedulePeek();
    }, 720);
  }, 1900 + Math.random() * 1800);
}

function handlePointerMove(event: PointerEvent) {
  pointerX.value = clamp(-5, (event.clientX / window.innerWidth - 0.5) * 10, 5);
  pointerY.value = clamp(-5, (event.clientY / window.innerHeight - 0.5) * 10, 5);
}

const accountProgress = computed(() => clamp(0, props.accountLength / 16, 1));
const commonLook = computed(() => {
  if (props.mode === "account") {
    return { x: 3.5 + accountProgress.value * 1.5, y: 2.2 };
  }
  if (props.mode === "password" || props.mode === "visible") {
    return { x: -4, y: -3.5 };
  }
  return { x: pointerX.value, y: pointerY.value };
});

const purpleLook = computed(() => {
  if (props.mode === "visible" && props.passwordLength > 0) {
    return purplePeeking.value ? { x: 4.5, y: 4 } : { x: -4, y: -3.5 };
  }
  return commonLook.value;
});

const purplePupilStyle = computed(() => ({
  transform: `translate(${purpleLook.value.x}px, ${purpleLook.value.y}px)`
}));
const commonPupilStyle = computed(() => ({
  transform: `translate(${commonLook.value.x}px, ${commonLook.value.y}px)`
}));

const purpleBodyStyle = computed(() => {
  if (props.mode === "visible") return { height: "91%", transform: "skewX(0deg)" };
  if (props.mode === "password") return { height: "100%", transform: "skewX(-12deg) translateX(7%)" };
  if (props.mode === "account") {
    return {
      height: "100%",
      transform: `skewX(${-9 - accountProgress.value * 3}deg) translateX(${5 + accountProgress.value * 3}%)`
    };
  }
  return { height: "91%", transform: `skewX(${-pointerX.value * 0.65}deg)` };
});

const blackBodyStyle = computed(() => {
  if (props.mode === "visible") return { transform: "skewX(0deg)" };
  if (props.mode === "account") return { transform: "skewX(9deg) translateX(9%)" };
  if (props.mode === "password") return { transform: "skewX(-5deg) translateX(-6%)" };
  return { transform: `skewX(${-pointerX.value * 0.8}deg)` };
});

const orangeBodyStyle = computed(() => ({
  transform: props.mode === "visible" ? "skewX(0deg)" : `skewX(${-commonLook.value.x * 0.45}deg)`
}));

const yellowBodyStyle = computed(() => ({
  transform:
    props.mode === "visible"
      ? "skewX(0deg)"
      : props.mode === "password"
        ? "skewX(-6deg) translateX(-4%)"
        : `skewX(${-commonLook.value.x * 0.55}deg)`
}));

const mouthStyle = computed(() => ({
  transform: `translate(${commonLook.value.x * 0.85}px, ${commonLook.value.y * 0.45}px)`
}));

watch(
  () => [props.mode, props.passwordLength] as const,
  ([mode, passwordLength]) => {
    clearTrackedTimeout(peekStartTimer);
    clearTrackedTimeout(peekEndTimer);
    purplePeeking.value = false;
    if (mode === "visible" && passwordLength > 0) schedulePeek();
  },
  { immediate: true }
);

onMounted(() => {
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  scheduleBlink(purpleBlinking);
  scheduleBlink(blackBlinking);
});

onUnmounted(() => {
  window.removeEventListener("pointermove", handlePointerMove);
  timers.forEach(timer => window.clearTimeout(timer));
  timers.clear();
});
</script>

<style scoped>
.character-stage {
  position: relative;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  padding: clamp(2rem, 4vw, 3.75rem);
  overflow: hidden;
  isolation: isolate;
  color: #fff;
  background: #25252b;
  border-right: 1px solid rgb(255 255 255 / 0.08);
}

.stage-grid,
.stage-glow {
  position: absolute;
  pointer-events: none;
}

.stage-grid {
  inset: 0;
  z-index: -3;
  opacity: 0.35;
  background-image:
    linear-gradient(rgb(255 255 255 / 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgb(255 255 255 / 0.055) 1px, transparent 1px);
  background-size: 24px 24px;
  mask-image: linear-gradient(to bottom, black, transparent 82%);
}

.stage-glow {
  z-index: -2;
  border-radius: 999px;
  filter: blur(70px);
}

.stage-glow-top {
  top: -12rem;
  right: -6rem;
  width: 28rem;
  height: 28rem;
  background: rgb(108 63 245 / 0.35);
}

.stage-glow-bottom {
  left: -10rem;
  bottom: -15rem;
  width: 36rem;
  height: 36rem;
  background: rgb(255 155 107 / 0.2);
}

.stage-brand {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 1rem;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.stage-brand-mark {
  width: 2.2rem;
  height: 2.2rem;
  display: grid;
  grid-template-columns: repeat(2, 0.42rem);
  place-content: center;
  gap: 0.22rem;
  border: 1px solid rgb(255 255 255 / 0.15);
  border-radius: 0.7rem;
  background: rgb(255 255 255 / 0.1);
  box-shadow: 0 0.75rem 2rem rgb(0 0 0 / 0.18);
}

.stage-brand-mark i {
  width: 0.42rem;
  height: 0.42rem;
  border-radius: 0.12rem;
  background: #fff;
}

.stage-brand-mark i:nth-child(2) {
  background: #e8d754;
}

.stage-brand-mark i:nth-child(3) {
  background: #ff9b6b;
}

.stage-brand-mark i:nth-child(4) {
  background: #8f70f8;
}

.character-scene {
  min-height: 0;
  flex: 1;
  display: grid;
  place-items: end center;
  padding: 3rem 0 clamp(1rem, 4vh, 3.5rem);
}

.character-canvas {
  position: relative;
  width: min(88%, 550px);
  aspect-ratio: 550 / 440;
}

.character-body {
  position: absolute;
  bottom: 0;
  transform-origin: center bottom;
  transition:
    height 620ms cubic-bezier(0.22, 1, 0.36, 1),
    transform 620ms cubic-bezier(0.22, 1, 0.36, 1);
}

.character-purple {
  left: 12.73%;
  z-index: 1;
  width: 32.73%;
  height: 91%;
  border-radius: 0.75rem 0.75rem 0 0;
  background: #6c3ff5;
  box-shadow: inset -1rem 0 2rem rgb(38 19 100 / 0.12);
}

.character-black {
  left: 43.64%;
  z-index: 2;
  width: 21.82%;
  height: 70.45%;
  border-radius: 0.6rem 0.6rem 0 0;
  background: #2d2d2d;
  box-shadow: inset -0.75rem 0 1.5rem rgb(0 0 0 / 0.12);
}

.character-orange {
  left: 0;
  z-index: 3;
  width: 43.64%;
  height: 45.45%;
  border-radius: 50% 50% 0 0;
  background: #ff9b6b;
  box-shadow: inset -1rem 0 2rem rgb(126 56 22 / 0.1);
}

.character-yellow {
  left: 56.36%;
  z-index: 4;
  width: 25.45%;
  height: 52.27%;
  border-radius: 50% 50% 0 0;
  background: #e8d754;
  box-shadow: inset -1rem 0 2rem rgb(110 98 21 / 0.08);
}

.character-face {
  position: absolute;
  display: flex;
  transition:
    left 480ms cubic-bezier(0.22, 1, 0.36, 1),
    top 480ms cubic-bezier(0.22, 1, 0.36, 1);
}

.purple-face {
  left: 25%;
  top: 8%;
  gap: 2rem;
}

.black-face {
  left: 22%;
  top: 9%;
  gap: 1.5rem;
}

.orange-face {
  left: 34%;
  top: 42%;
  gap: 2rem;
}

.yellow-face {
  left: 27%;
  top: 15%;
  gap: 1.5rem;
}

.is-account .purple-face,
.is-password .purple-face {
  left: 31%;
  top: 14%;
}

.is-account .black-face {
  left: 27%;
  top: 5%;
}

.is-visible .purple-face {
  left: 12%;
}

.is-visible .black-face {
  left: 8%;
}

.is-visible .orange-face {
  left: 22%;
}

.is-visible .yellow-face {
  left: 14%;
}

.character-eye {
  width: 1.125rem;
  height: 1.125rem;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 999px;
  background: #fff;
  transition: height 90ms ease;
}

.character-eye-small {
  width: 1rem;
  height: 1rem;
}

.character-eye i,
.character-dot-eye {
  display: block;
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 999px;
  background: #2d2d2d;
  transition: transform 110ms ease-out;
}

.character-eye i {
  width: 0.44rem;
  height: 0.44rem;
}

.character-eye-small i {
  width: 0.375rem;
  height: 0.375rem;
}

.character-eye.is-closed {
  height: 2px;
}

.character-eye.is-closed i {
  opacity: 0;
}

.yellow-mouth {
  position: absolute;
  left: 18%;
  top: 38%;
  width: 57%;
  height: 4px;
  border-radius: 999px;
  background: #2d2d2d;
  transition: transform 110ms ease-out;
}

.stage-footer {
  position: relative;
  z-index: 2;
  display: flex;
  gap: 1.5rem;
  color: rgb(255 255 255 / 0.58);
  font-size: 0.75rem;
}

.stage-footer span + span::before {
  content: "·";
  margin-right: 1.5rem;
}

@media (max-width: 960px) {
  .character-stage {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .character-body,
  .character-face,
  .character-eye,
  .character-eye i,
  .character-dot-eye,
  .yellow-mouth {
    transition-duration: 0ms;
  }
}
</style>
