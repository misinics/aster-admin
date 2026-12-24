<template>
  <section class="space-y-3">
    <div class="fm-card flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
      <div class="min-w-0 flex-1">
        <h2 class="truncate text-base font-semibold">{{ title }}</h2>
        <p v-if="description" class="mt-1 text-xs text-muted-foreground">{{ description }}</p>
      </div>

      <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div v-if="searchable" class="relative w-full sm:w-72">
          <Search class="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            v-model="searchValue"
            class="pl-9"
            :placeholder="searchPlaceholder"
            @keydown.enter="emitSearch"
          />
        </div>

        <slot name="toolbar" />

        <Button variant="outline" size="icon" :disabled="loading" @click="emit('refresh')">
          <RotateCw :class="cn('size-4', loading && 'animate-spin')" />
          <span class="sr-only">刷新</span>
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="icon">
              <Settings2 class="size-4" />
              <span class="sr-only">列设置</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-44">
            <DropdownMenuLabel>列显示</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuCheckboxItem
              v-for="column in table.getAllLeafColumns().filter(item => item.getCanHide())"
              :key="column.id"
              :model-value="column.getIsVisible()"
              @update:model-value="column.toggleVisibility(Boolean($event))"
              @select.prevent
            >
              {{ column.columnDef.meta?.label ?? column.id }}
            </DropdownMenuCheckboxItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>

    <div class="fm-card overflow-hidden">
      <Table class="min-w-[1040px]">
        <TableHeader>
          <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
            <TableHead
              v-for="header in headerGroup.headers"
              :key="header.id"
              :class="cn('h-10 whitespace-nowrap text-xs font-semibold', getAlignClass(header.column.columnDef.meta?.align))"
              :style="{ width: header.column.columnDef.meta?.width }"
            >
              <FlexRender
                v-if="!header.isPlaceholder"
                :render="header.column.columnDef.header"
                :props="header.getContext()"
              />
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          <template v-if="loading">
            <TableRow v-for="rowIndex in 6" :key="rowIndex">
              <TableCell v-for="cellIndex in visibleColumnCount" :key="cellIndex">
                <Skeleton class="h-5 w-full" />
              </TableCell>
            </TableRow>
          </template>

          <template v-else-if="table.getRowModel().rows.length">
            <TableRow v-for="row in table.getRowModel().rows" :key="row.id">
              <TableCell
                v-for="cell in row.getVisibleCells()"
                :key="cell.id"
                :class="cn('h-12 align-middle', getAlignClass(cell.column.columnDef.meta?.align))"
              >
                <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
              </TableCell>
            </TableRow>
          </template>

          <TableRow v-else>
            <TableCell :colspan="visibleColumnCount" class="h-32 text-center text-sm text-muted-foreground">
              暂无数据
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>

    <div class="fm-card flex flex-col gap-3 px-3 py-2 text-sm text-muted-foreground sm:flex-row sm:items-center">
      <div>共 {{ total }} 条，当前第 {{ pageIndex + 1 }} / {{ pageCount }} 页</div>
      <div class="ml-auto flex items-center gap-2">
        <Button variant="outline" size="sm" :disabled="pageIndex <= 0 || loading" @click="goPrevious">
          <ChevronLeft class="size-4" />
          上一页
        </Button>
        <Button variant="outline" size="sm" :disabled="pageIndex >= pageCount - 1 || loading" @click="goNext">
          下一页
          <ChevronRight class="size-4" />
        </Button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts" generic="TData">
import type {
  ColumnDef,
  PaginationState,
  Updater,
  VisibilityState
} from "@tanstack/vue-table";
import { FlexRender, getCoreRowModel, useVueTable } from "@tanstack/vue-table";
import {
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Search,
  Settings2
} from "lucide-vue-next";
import { computed, ref, watch } from "vue";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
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

const props = withDefaults(
  defineProps<{
    title: string;
    description?: string;
    columns: ColumnDef<TData, unknown>[];
    data: TData[];
    total: number;
    pagination: PaginationState;
    loading?: boolean;
    searchable?: boolean;
    search?: string;
    searchPlaceholder?: string;
  }>(),
  {
    description: "",
    loading: false,
    searchable: true,
    search: "",
    searchPlaceholder: "搜索"
  }
);

const emit = defineEmits<{
  "update:pagination": [PaginationState];
  "update:search": [string];
  search: [];
  refresh: [];
}>();

const columnVisibility = ref<VisibilityState>({});
const searchValue = ref(props.search);

watch(
  () => props.search,
  value => {
    searchValue.value = value;
  }
);

const pageIndex = computed(() => props.pagination.pageIndex);
const pageCount = computed(() => Math.max(1, Math.ceil(props.total / props.pagination.pageSize)));

const table = useVueTable({
  get data() {
    return props.data;
  },
  get columns() {
    return props.columns;
  },
  get pageCount() {
    return pageCount.value;
  },
  getCoreRowModel: getCoreRowModel(),
  manualPagination: true,
  state: {
    get pagination() {
      return props.pagination;
    },
    get columnVisibility() {
      return columnVisibility.value;
    }
  },
  onPaginationChange: updater => {
    emit("update:pagination", resolveUpdater(updater, props.pagination));
  },
  onColumnVisibilityChange: updater => {
    columnVisibility.value = resolveUpdater(updater, columnVisibility.value);
  }
});

const visibleColumnCount = computed(() => Math.max(1, table.getVisibleLeafColumns().length));

function resolveUpdater<TValue>(updater: Updater<TValue>, previous: TValue) {
  if (typeof updater === "function") {
    return (updater as (old: TValue) => TValue)(previous);
  }

  return updater;
}

function emitSearch() {
  emit("update:search", searchValue.value);
  emit("search");
}

function goPrevious() {
  table.previousPage();
}

function goNext() {
  table.nextPage();
}

function getAlignClass(align?: "left" | "center" | "right") {
  if (align === "center") return "text-center";
  if (align === "right") return "text-right";
  return "text-left";
}
</script>
