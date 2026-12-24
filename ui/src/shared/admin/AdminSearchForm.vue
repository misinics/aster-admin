<template>
  <section v-if="searchColumns.length" class="rounded-lg border bg-card p-4 shadow-xs">
    <form
      v-if="compact"
      class="flex flex-wrap items-end gap-x-3 gap-y-3"
      @submit.prevent="emit('search')"
    >
      <div
        v-for="column in searchColumns"
        :key="searchKey(column)"
        class="w-full space-y-1.5 sm:w-[240px]"
      >
        <label class="text-xs font-medium text-foreground">
          {{ column.search?.label || column.label }}
        </label>

        <component
          :is="column.search.component"
          v-if="column.search?.component"
          :model-value="fieldValue(searchKey(column))"
          @update:model-value="updateField(searchKey(column), $event)"
        />

        <AdminDateTimeRange
          v-else-if="column.search?.type === 'datetime-range'"
          :start-value="rangeValue(rangeStartKey(column))"
          :end-value="rangeValue(rangeEndKey(column))"
          :disabled="column.search?.disabled || loading"
          @update:start-value="updateField(rangeStartKey(column), $event)"
          @update:end-value="updateField(rangeEndKey(column), $event)"
        />

        <Select
          v-else-if="column.search?.type === 'select'"
          :model-value="selectValue(searchKey(column))"
          :disabled="column.search?.disabled || loading"
          @update:model-value="updateField(searchKey(column), $event)"
        >
          <SelectTrigger>
            <SelectValue :placeholder="column.search?.placeholder || `请选择${column.label || ''}`" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="option in column.search?.options || column.options || []"
              :key="String(option.value)"
              :value="String(option.value)"
              :disabled="option.disabled"
            >
              {{ option.label }}
            </SelectItem>
          </SelectContent>
        </Select>

        <Input
          v-else
          :model-value="inputValue(searchKey(column))"
          :type="inputType(column)"
          :disabled="column.search?.disabled || loading"
          :placeholder="column.search?.placeholder || `请输入${column.label || ''}`"
          @update:model-value="updateField(searchKey(column), $event)"
        />
      </div>

      <div class="ml-auto flex shrink-0 items-center gap-2">
        <Button type="button" variant="outline" size="sm" :disabled="loading" @click="emit('reset')">
          <RotateCcw class="size-3.5" />
          重置
        </Button>
        <Button type="submit" size="sm" :disabled="loading">
          <Search class="size-3.5" />
          搜索
        </Button>
      </div>
    </form>

    <form
      v-else
      class="space-y-3"
      @submit.prevent="emit('search')"
    >
      <div class="grid gap-x-4 gap-y-3 md:grid-cols-2 xl:grid-cols-4">
        <div v-for="column in searchColumns" :key="searchKey(column)" class="space-y-1.5">
          <label class="text-xs font-medium text-foreground">
            {{ column.search?.label || column.label }}
          </label>

          <component
            :is="column.search.component"
            v-if="column.search?.component"
            :model-value="fieldValue(searchKey(column))"
            @update:model-value="updateField(searchKey(column), $event)"
          />

          <AdminDateTimeRange
            v-else-if="column.search?.type === 'datetime-range'"
            :start-value="rangeValue(rangeStartKey(column))"
            :end-value="rangeValue(rangeEndKey(column))"
            :disabled="column.search?.disabled || loading"
            @update:start-value="updateField(rangeStartKey(column), $event)"
            @update:end-value="updateField(rangeEndKey(column), $event)"
          />

          <Select
            v-else-if="column.search?.type === 'select'"
            :model-value="selectValue(searchKey(column))"
            :disabled="column.search?.disabled || loading"
            @update:model-value="updateField(searchKey(column), $event)"
          >
            <SelectTrigger>
              <SelectValue :placeholder="column.search?.placeholder || `请选择${column.label || ''}`" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="option in column.search?.options || column.options || []"
                :key="String(option.value)"
                :value="String(option.value)"
                :disabled="option.disabled"
              >
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>

          <Input
            v-else
            :model-value="inputValue(searchKey(column))"
            :type="inputType(column)"
            :disabled="column.search?.disabled || loading"
            :placeholder="column.search?.placeholder || `请输入${column.label || ''}`"
            @update:model-value="updateField(searchKey(column), $event)"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2 border-t pt-3">
        <Button type="button" variant="outline" size="sm" :disabled="loading" @click="emit('reset')">
          <RotateCcw class="size-3.5" />
          重置
        </Button>
        <Button type="submit" size="sm" :disabled="loading">
          <Search class="size-3.5" />
          搜索
        </Button>
      </div>
    </form>
  </section>
</template>

<script setup lang="ts" generic="TData extends Record<string, unknown>">
import { computed } from "vue";
import { RotateCcw, Search } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import AdminDateTimeRange from "./AdminDateTimeRange.vue";
import type { AdminColumn, AdminSearchModel } from "./types";

const props = withDefaults(
  defineProps<{
    columns: AdminColumn<TData>[];
    modelValue: AdminSearchModel;
    loading?: boolean;
  }>(),
  {
    loading: false
  }
);

const emit = defineEmits<{
  "update:modelValue": [AdminSearchModel];
  search: [];
  reset: [];
}>();

const searchColumns = computed(() => props.columns.filter(column => column.search && column.visible !== false));
const compact = computed(() => searchColumns.value.length <= 3);

function searchKey(column: AdminColumn<TData>) {
  return column.search?.key || column.prop || "";
}

function rangeStartKey(column: AdminColumn<TData>) {
  return column.search?.startKey || "startTime";
}

function rangeEndKey(column: AdminColumn<TData>) {
  return column.search?.endKey || "endTime";
}

function rangeValue(key: string) {
  const value = fieldValue(key);
  return typeof value === "string" || typeof value === "number" ? value : undefined;
}

function fieldValue(key: string) {
  return props.modelValue[key];
}

function inputType(column: AdminColumn<TData>) {
  if (column.search?.type === "number") return "number";
  if (column.search?.type === "datetime-local") return "datetime-local";
  return "text";
}

function inputValue(key: string) {
  const value = fieldValue(key);
  return typeof value === "string" || typeof value === "number" ? value : "";
}

function selectValue(key: string) {
  const value = fieldValue(key);
  if (typeof value === "boolean") return String(value);
  return typeof value === "string" || typeof value === "number" ? String(value) : undefined;
}

function updateField(key: string, value: unknown) {
  emit("update:modelValue", {
    ...props.modelValue,
    [key]: value as AdminSearchModel[string]
  });
}
</script>
