<template></template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import { requestAdminConfirm } from "./confirm";

interface Props {
  enabled?: boolean;
  checkUpdatesInterval?: number;
  checkUpdateUrl?: string;
}

const props = withDefaults(defineProps<Props>(), {
  enabled: true,
  checkUpdatesInterval: 1,
  checkUpdateUrl: import.meta.env.BASE_URL || "/"
});

const currentVersionTag = ref("");
const lastVersionTag = ref("");
const timer = ref<number>();

let checkingUpdates = false;
let noticePending = false;

function isLocalHost() {
  return ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
}

async function getVersionTag() {
  if (!props.enabled || isLocalHost()) return null;

  try {
    const response = await fetch(props.checkUpdateUrl, {
      cache: "no-cache",
      method: "HEAD",
      redirect: "manual"
    });

    return response.headers.get("etag") || response.headers.get("last-modified");
  } catch {
    return null;
  }
}

async function checkForUpdates() {
  if (checkingUpdates || noticePending) return;

  checkingUpdates = true;

  try {
    const versionTag = await getVersionTag();
    if (!versionTag) return;

    if (!lastVersionTag.value) {
      lastVersionTag.value = versionTag;
      return;
    }

    if (lastVersionTag.value === versionTag) return;

    stop();
    noticePending = true;
    currentVersionTag.value = versionTag;

    const confirmed = await requestAdminConfirm({
      title: "新版本可用",
      message: "检测到系统已发布新版本，刷新后即可使用最新页面。",
      confirmText: "刷新",
      cancelText: "稍后",
      variant: "default"
    });

    lastVersionTag.value = currentVersionTag.value;
    noticePending = false;

    if (confirmed) {
      window.location.reload();
      return;
    }

    start();
  } finally {
    checkingUpdates = false;
  }
}

function start() {
  stop();

  if (!props.enabled || props.checkUpdatesInterval <= 0 || isLocalHost()) return;

  timer.value = window.setInterval(() => {
    void checkForUpdates();
  }, props.checkUpdatesInterval * 60 * 1000);
}

function stop() {
  if (!timer.value) return;

  window.clearInterval(timer.value);
  timer.value = undefined;
}

function handleVisibilityChange() {
  if (document.hidden) {
    stop();
    return;
  }

  void checkForUpdates().finally(start);
}

onMounted(() => {
  start();
  document.addEventListener("visibilitychange", handleVisibilityChange);
});

onUnmounted(() => {
  stop();
  document.removeEventListener("visibilitychange", handleVisibilityChange);
});
</script>
