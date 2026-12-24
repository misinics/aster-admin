import { computed, onMounted, ref, type Ref } from "vue";
import type {
  AdminDataCallback,
  AdminPageResult,
  AdminPagination,
  AdminSearchModel,
  AdminTableRequest
} from "./types";

interface UseCrudTableOptions<TData> {
  requestApi?: AdminTableRequest<TData>;
  dataCallback?: AdminDataCallback<TData>;
  initParam?: Record<string, unknown>;
  immediate?: boolean;
  pageable?: boolean;
  pageSize?: number;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMeaningful(value: unknown) {
  if (Array.isArray(value)) return value.length > 0;
  return value !== "" && value !== null && value !== undefined;
}

function cleanParams(params: Record<string, unknown>) {
  return Object.fromEntries(Object.entries(params).filter(([, value]) => isMeaningful(value)));
}

function normalizePageResult<TData>(source: unknown): AdminPageResult<TData> {
  if (Array.isArray(source)) {
    return {
      list: source as TData[],
      total: source.length
    };
  }

  if (isObject(source)) {
    const data = isObject(source.data) ? source.data : source;
    const list = Array.isArray(data.list)
      ? data.list
      : Array.isArray(data.items)
        ? data.items
      : Array.isArray(data.records)
        ? data.records
        : Array.isArray(data.rows)
          ? data.rows
          : [];

    const total = Number(data.total ?? data.totalCount ?? list.length);

    return {
      list: list as TData[],
      total
    };
  }

  return {
    list: [],
    total: 0
  };
}

export function useCrudTable<TData>(options: UseCrudTableOptions<TData>) {
  const loading = ref(false);
  const data = ref<TData[]>([]) as Ref<TData[]>;
  const total = ref(0);
  const searchParam = ref<AdminSearchModel>({});
  const pagination = ref<AdminPagination>({
    page: 1,
    pageSize: options.pageSize ?? 10
  });

  const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pagination.value.pageSize)));

  async function getTableList() {
    if (!options.requestApi) return;

    loading.value = true;
    try {
      const pageParam = options.pageable === false ? {} : pagination.value;
      const params = cleanParams({
        ...(options.initParam ?? {}),
        ...searchParam.value,
        ...pageParam
      });
      const response = await options.requestApi(params);
      const result = options.dataCallback ? options.dataCallback(response) : normalizePageResult<TData>(response);

      data.value = result.list;
      total.value = result.total;
    } finally {
      loading.value = false;
    }
  }

  function search() {
    pagination.value = {
      ...pagination.value,
      page: 1
    };
    void getTableList();
  }

  function reset() {
    searchParam.value = {};
    pagination.value = {
      ...pagination.value,
      page: 1
    };
    void getTableList();
  }

  function setPage(page: number) {
    pagination.value = {
      ...pagination.value,
      page
    };
    void getTableList();
  }

  function setPageSize(pageSize: number) {
    pagination.value = {
      page: 1,
      pageSize
    };
    void getTableList();
  }

  if (options.immediate !== false) {
    onMounted(() => {
      void getTableList();
    });
  }

  return {
    data,
    loading,
    total,
    searchParam,
    pagination,
    pageCount,
    getTableList,
    search,
    reset,
    setPage,
    setPageSize
  };
}
