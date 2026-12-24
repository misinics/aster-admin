import { computed, ref } from "vue";
import { defineStore } from "pinia";

interface LoadingTask {
  id: number;
  message: string;
}

let nextTaskId = 0;

export const useGlobalLoadingStore = defineStore("global-loading", () => {
  const tasks = ref<LoadingTask[]>([]);
  const visible = computed(() => tasks.value.length > 0);
  const message = computed(() => tasks.value.at(-1)?.message || "正在加载，请稍候...");

  function start(message: string) {
    const id = ++nextTaskId;
    tasks.value.push({ id, message });
    return id;
  }

  function finish(id?: number) {
    if (id === undefined) return;
    tasks.value = tasks.value.filter(task => task.id !== id);
  }

  return {
    visible,
    message,
    start,
    finish
  };
});
