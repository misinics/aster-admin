<template>
  <section class="space-y-3">
    <AdminSearchForm
      v-model="table.searchParam.value"
      :columns="columns"
      :loading="table.loading.value"
      @search="table.search"
      @reset="handleReset"
    />

    <div class="rounded-lg border bg-card shadow-xs">
      <div class="flex flex-col gap-3 border-b px-4 py-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="min-w-0">
          <h2 class="truncate text-base font-semibold text-foreground">{{ title }}</h2>
          <p v-if="description" class="mt-0.5 text-xs text-muted-foreground">{{ description }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <slot
            name="tableHeader"
            :selected-rows="selectedRows"
            :selected-list-ids="selectedListIds"
            :is-selected="selectedRows.length > 0"
          />
          <slot
            name="toolbar"
            :selected-rows="selectedRows"
            :selected-list-ids="selectedListIds"
            :is-selected="selectedRows.length > 0"
          />
          <Button variant="outline" size="icon-sm" :disabled="table.loading.value" @click="table.getTableList">
            <RotateCw :class="cn('size-4', table.loading.value && 'animate-spin')" />
            <span class="sr-only">刷新</span>
          </Button>
        </div>
      </div>

      <div class="overflow-x-auto">
        <Table class="table-auto" :style="{ minWidth: tableMinWidth }">
          <TableHeader>
            <TableRow>
              <TableHead
                v-for="column in displayColumns"
                :key="columnKey(column)"
                :class="cn('whitespace-nowrap', alignClass(column.align))"
                :style="columnStyle(column)"
              >
                <Checkbox
                  v-if="column.type === 'selection'"
                  :model-value="allCurrentPageSelected"
                  :disabled="table.loading.value || !rows.length"
                  @update:model-value="toggleAll"
                />
                <template v-else>{{ column.label }}</template>
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            <template v-if="table.loading.value">
              <TableRow v-for="rowIndex in 6" :key="rowIndex">
                <TableCell v-for="column in displayColumns" :key="columnKey(column)">
                  <Skeleton class="h-5 w-full" />
                </TableCell>
              </TableRow>
            </template>

            <template v-else-if="rows.length">
              <TableRow v-for="(row, rowIndex) in rows" :key="rowIdentity(row, rowIndex)">
                <TableCell
                  v-for="column in displayColumns"
                  :key="columnKey(column)"
                  :class="cn('whitespace-nowrap', alignClass(column.align))"
                  :style="columnStyle(column)"
                >
                  <Checkbox
                    v-if="column.type === 'selection'"
                    :model-value="selectedKeys.includes(rowIdentity(row, rowIndex))"
                    :disabled="!isRowSelectable(row)"
                    @update:model-value="value => toggleRow(row, rowIndex, Boolean(value))"
                  />
                  <slot
                    v-else-if="column.prop && $slots[column.prop]"
                    :name="column.prop"
                    :row="row"
                    :value="cellValue(row, column)"
                    :index="rowIndex"
                  />
                  <template v-else>
                    {{ formattedValue(row, column, rowIndex) }}
                  </template>
                </TableCell>
              </TableRow>
            </template>

            <TableRow v-else>
              <TableCell :colspan="displayColumns.length || 1" class="h-36 text-center text-sm text-muted-foreground">
                暂无数据
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div
        v-if="pageable"
        class="flex flex-col gap-3 border-t px-4 py-3 text-sm text-muted-foreground lg:flex-row lg:items-center"
      >
        <span class="tabular-nums">共 {{ table.total.value }} 条 · 第 {{ table.pagination.value.page }} / {{ table.pageCount.value }} 页</span>
        <div class="flex flex-wrap items-center gap-2 lg:ml-auto">
          <Select :model-value="String(table.pagination.value.pageSize)" @update:model-value="value => table.setPageSize(Number(value))">
            <SelectTrigger class="h-8 w-[110px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="size in pageSizes" :key="size" :value="String(size)">
                {{ size }} 条/页
              </SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon-sm"
            :disabled="table.pagination.value.page <= 1 || table.loading.value"
            @click="table.setPage(table.pagination.value.page - 1)"
          >
            <ChevronLeft class="size-4" />
            <span class="sr-only">上一页</span>
          </Button>
          <Button
            variant="outline"
            size="icon-sm"
            :disabled="table.pagination.value.page >= table.pageCount.value || table.loading.value"
            @click="table.setPage(table.pagination.value.page + 1)"
          >
            <ChevronRight class="size-4" />
            <span class="sr-only">下一页</span>
          </Button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts" generic="TData extends Record<string, unknown>">
import { computed, ref, shallowRef } from "vue";
import { ChevronLeft, ChevronRight, RotateCw } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import AdminSearchForm from "./AdminSearchForm.vue";
import { useCrudTable } from "./useCrudTable";
import type { AdminColumn, AdminDataCallback, AdminId, AdminTableRequest } from "./types";
import { formatDateTime } from "@/shared/utils/date";

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    columns: AdminColumn<TData>[];
    requestApi?: AdminTableRequest<TData>;
    dataCallback?: AdminDataCallback<TData>;
    initParam?: Record<string, unknown>;
    rowKey?: string;
    tableMinWidth?: string;
    pageSizes?: number[];
    immediate?: boolean;
    pageable?: boolean;
  }>(),
  {
    description: "",
    rowKey: "id",
    tableMinWidth: "960px",
    pageSizes: () => [10, 20, 50],
    immediate: true,
    pageable: true
  }
);

const table = useCrudTable<TData>({
  requestApi: props.requestApi,
  dataCallback: props.dataCallback,
  initParam: props.initParam,
  immediate: props.immediate,
  pageable: props.pageable
});

const selectedKeys = ref<AdminId[]>([]);
const selectedRows = shallowRef<TData[]>([]);

const displayColumns = computed(() => props.columns.filter(column => column.visible !== false && column.tableVisible !== false));
const rows = computed(() => table.data.value as TData[]);
const selectedListIds = computed(() => selectedRows.value.map(row => rowField(row, props.rowKey)).filter(Boolean));
const selectionColumn = computed(() => displayColumns.value.find(column => column.type === "selection"));
const selectableRows = computed(() => rows.value.filter(row => isRowSelectable(row)));
const allCurrentPageSelected = computed(() => {
  const currentRows = selectableRows.value;
  return Boolean(currentRows.length && currentRows.every(row => selectedKeys.value.includes(rowIdentity(row, rows.value.indexOf(row)))));
});

function columnKey(column: AdminColumn<TData>) {
  return column.type || column.prop || column.label || "column";
}

function rowIdentity(row: TData, index: number) {
  return (rowField(row, props.rowKey) as AdminId | undefined) ?? index;
}

function cellValue(row: TData, column: AdminColumn<TData>) {
  return column.prop ? rowField(row, column.prop) : undefined;
}

function rowField(row: TData, key: string) {
  return (row as Record<string, unknown>)[key];
}

function formattedValue(row: TData, column: AdminColumn<TData>, index: number) {
  const value = cellValue(row, column);
  if (column.formatter) return column.formatter(value, row, index);
  if (column.prop?.endsWith("At") && (typeof value === "string" || value instanceof Date)) {
    return formatDateTime(value);
  }
  return value === "" || value === null || value === undefined ? "-" : String(value);
}

function alignClass(align?: "left" | "center" | "right") {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "text-left";
}

function columnStyle(column: AdminColumn<TData>) {
  if (column.prop !== "operation" || !column.width) return undefined;

  return {
    width: column.width,
    minWidth: column.width
  };
}

function isRowSelectable(row: TData) {
  return selectionColumn.value?.selectable?.(row) ?? true;
}

function toggleRow(row: TData, index: number, checked: boolean) {
  if (!isRowSelectable(row)) return;
  const key = rowIdentity(row, index);
  if (checked) {
    if (!selectedKeys.value.includes(key)) {
      selectedKeys.value = [...selectedKeys.value, key];
      selectedRows.value = [...selectedRows.value, row];
    }
    return;
  }

  selectedKeys.value = selectedKeys.value.filter(item => item !== key);
  selectedRows.value = selectedRows.value.filter(item => rowIdentity(item, index) !== key);
}

function toggleAll(value: boolean | "indeterminate") {
  if (!value) {
    clearSelection();
    return;
  }

  selectedKeys.value = selectableRows.value.map(row => rowIdentity(row, rows.value.indexOf(row)));
  selectedRows.value = [...selectableRows.value];
}

function clearSelection() {
  selectedKeys.value = [];
  selectedRows.value = [];
}

function setTableData(data: TData[]) {
  table.data.value = data;
  table.total.value = data.length;
  clearSelection();
}

function handleReset() {
  clearSelection();
  table.reset();
}

defineExpose({
  getTableList: table.getTableList,
  search: table.search,
  reset: table.reset,
  setTableData,
  clearSelection,
  selectedRows,
  selectedListIds,
  tableData: rows
});
</script>
