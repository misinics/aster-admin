# Frontend CRUD Page Guide

本指南用于在当前 Vue 管理后台里快速叠加新的 CRUD 页面。新增页面必须以后端 `/api/v1` 为准，使用统一请求层、动态路由、菜单权限和后台基础组件。

## 目标结构

推荐每个管理模块使用下面结构：

```text
src/modules/<domain>
├── api
│   ├── <module>.ts
│   └── types.ts
└── <module>Manage
    ├── components
    │   └── <Module>DrawerForm.vue
    └── index.vue
```

如果是系统底座能力，放在 `src/modules/system`；业务模块建议独立 domain，例如 `src/modules/article`。

当前系统模块为了集中维护，API 聚合在：

```text
src/modules/system/api
```

新业务模块可以独立建自己的 `api` 目录，避免系统模块继续变胖。

## 1. 类型定义

先按后端字段定义类型，不保留旧字段别名。

```ts
import type { PageParams } from "@/shared/api/types";

export interface ArticlePageParams extends PageParams {
  title?: string;
  status?: string;
}

export interface ArticleInfo extends Record<string, unknown> {
  id: string;
  title: string;
  summary?: string | null;
  status: "DRAFT" | "PUBLISHED";
  sort?: number;
  createdAt?: string;
  updatedAt?: string;
}
```

字段以接口返回为准：

- 分页数据：`items/page/pageSize/total`
- 用户字段：`username/nickname/status`
- 不使用旧字段：`list/userName/roleName/enableStatus`

## 2. API 文件

所有请求统一使用 `@/shared/api/request`。

```ts
import type { PageResult } from "@/shared/api/types";
import { request } from "@/shared/api/request";
import type { ArticleInfo, ArticlePageParams } from "./types";

export function getArticlePage(params: ArticlePageParams) {
  return request<PageResult<ArticleInfo>>({
    url: "/articles",
    method: "GET",
    params,
  });
}

export function getArticleDetail(id: string) {
  return request<ArticleInfo>({
    url: `/articles/${id}`,
    method: "GET",
  });
}

export function saveArticle(data: Partial<ArticleInfo>) {
  const { id, ...payload } = data;

  if (id) {
    return request<ArticleInfo>({
      url: `/articles/${id}`,
      method: "PATCH",
      data: payload,
    });
  }

  return request<ArticleInfo>({
    url: "/articles",
    method: "POST",
    data: payload,
  });
}

export function deleteArticle(id: string) {
  return request<unknown>({
    url: `/articles/${id}`,
    method: "DELETE",
  });
}
```

不要在 URL 里写 `/api/v1`，base URL 已在请求层和 Vite proxy 统一处理。

## 3. 列表页面

列表页面优先使用 `AdminProTable`，行内操作使用 `AuthButton`。

```vue
<template>
  <div class="space-y-3">
    <AdminProTable
      ref="tableRef"
      title="文章列表"
      :columns="columns"
      :request-api="getArticleTable"
      table-min-width="960px"
    >
      <template #tableHeader>
        <AuthButton action="create" @click="openDrawer('create')">
          <Plus class="size-4" />
          添加文章
        </AuthButton>
      </template>

      <template #status="{ row }">
        <StatusBadge :value="row.status" />
      </template>

      <template #operation="{ row }">
        <div class="flex flex-nowrap justify-center gap-1.5">
          <AuthButton action="view" variant="ghost" size="xs" @click="openDrawer('view', row)">
            <Eye class="size-3.5" />
            查看
          </AuthButton>
          <AuthButton action="edit" variant="ghost" size="xs" @click="openDrawer('edit', row)">
            <Pencil class="size-3.5" />
            编辑
          </AuthButton>
          <AuthButton action="delete" variant="ghost" size="xs" @click="removeArticle(row)">
            <Trash2 class="size-3.5" />
            删除
          </AuthButton>
        </div>
      </template>
    </AdminProTable>

    <ArticleDrawerForm
      v-model:open="drawerOpen"
      v-model="drawerForm"
      :mode="drawerMode"
      :loading="drawerLoading"
      @submit="submitDrawer"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { toast } from "vue-sonner";
import { Eye, Pencil, Plus, Trash2 } from "lucide-vue-next";
import {
  AdminProTable,
  AuthButton,
  StatusBadge,
  useConfirmAction,
  type AdminColumn,
} from "@/shared/admin";
import { deleteArticle, getArticleDetail, getArticlePage, saveArticle } from "../api/article";
import type { ArticleInfo, ArticlePageParams } from "../api/types";
import ArticleDrawerForm from "./components/ArticleDrawerForm.vue";

type DrawerMode = "create" | "edit" | "view";
type TableExpose = {
  getTableList: () => Promise<void>;
};

const tableRef = ref<TableExpose>();
const drawerOpen = ref(false);
const drawerLoading = ref(false);
const drawerMode = ref<DrawerMode>("create");
const drawerForm = ref<Partial<ArticleInfo>>({
  status: "DRAFT",
  sort: 0,
});

const columns: AdminColumn<ArticleInfo>[] = [
  {
    prop: "title",
    label: "标题",
    search: { type: "input", placeholder: "请输入标题" },
  },
  {
    prop: "status",
    label: "状态",
    search: {
      type: "select",
      options: [
        { label: "草稿", value: "DRAFT" },
        { label: "已发布", value: "PUBLISHED" },
      ],
    },
  },
  { prop: "sort", label: "排序", align: "center" },
  { prop: "createdAt", label: "创建时间" },
  { prop: "operation", label: "操作", width: "240px", align: "center" },
];

function getArticleTable(params: Record<string, unknown>) {
  return getArticlePage(params as unknown as ArticlePageParams);
}

async function openDrawer(mode: DrawerMode, row?: ArticleInfo) {
  drawerMode.value = mode;
  drawerLoading.value = false;

  if (mode === "create") {
    drawerForm.value = { status: "DRAFT", sort: 0 };
    drawerOpen.value = true;
    return;
  }

  drawerOpen.value = true;
  drawerLoading.value = true;
  try {
    if (!row?.id) return;
    drawerForm.value = await getArticleDetail(row.id);
  } finally {
    drawerLoading.value = false;
  }
}

async function submitDrawer(form: Partial<ArticleInfo>) {
  drawerLoading.value = true;
  try {
    await saveArticle({
      ...form,
      title: form.title?.trim() || "",
      summary: form.summary?.trim() || "",
      sort: Number(form.sort ?? 0),
    });
    toast.success(drawerMode.value === "edit" ? "编辑成功" : "新增成功");
    drawerOpen.value = false;
    await tableRef.value?.getTableList();
  } finally {
    drawerLoading.value = false;
  }
}

async function removeArticle(row: ArticleInfo) {
  const confirmed = await useConfirmAction({
    title: "删除文章",
    message: "删除后将不可恢复，是否确认删除？",
    successMessage: "删除成功",
    action: () => deleteArticle(row.id),
  });
  if (!confirmed) return;
  await tableRef.value?.getTableList();
}
</script>
```

## 4. 抽屉表单

表单优先用 `AdminDrawerProForm` + `AdminConfigForm` 字段配置。

```vue
<template>
  <AdminDrawerProForm
    :open="open"
    :title="drawerTitle"
    :description="drawerDescription"
    :fields="fields"
    :model-value="modelValue"
    :loading="loading"
    :view-mode="viewMode"
    :columns="1"
    @update:open="value => emit('update:open', value)"
    @update:model-value="value => emit('update:modelValue', value)"
    @submit="value => emit('submit', value)"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { AdminDrawerProForm, type AdminFormField } from "@/shared/admin";
import type { ArticleInfo } from "../../api/types";

type DrawerMode = "create" | "edit" | "view";

const props = withDefaults(
  defineProps<{
    open: boolean;
    mode: DrawerMode;
    modelValue: Partial<ArticleInfo>;
    loading?: boolean;
  }>(),
  {
    loading: false,
  },
);

const emit = defineEmits<{
  "update:open": [boolean];
  "update:modelValue": [Partial<ArticleInfo>];
  submit: [Partial<ArticleInfo>];
}>();

const viewMode = computed(() => props.mode === "view");
const drawerTitle = computed(() => {
  if (props.mode === "create") return "新增文章";
  if (props.mode === "edit") return "编辑文章";
  return "查看文章";
});
const drawerDescription = computed(() => "维护文章基础信息。");

const fields = computed<AdminFormField<Partial<ArticleInfo>>[]>(() => [
  {
    prop: "title",
    label: "标题",
    required: true,
    requiredMessage: "标题不能为空",
  },
  {
    prop: "status",
    label: "状态",
    type: "select",
    options: [
      { label: "草稿", value: "DRAFT" },
      { label: "已发布", value: "PUBLISHED" },
    ],
  },
  {
    prop: "summary",
    label: "摘要",
    type: "textarea",
    span: 2,
  },
  {
    prop: "sort",
    label: "排序",
    type: "number",
  },
]);
</script>
```

如果需要树选择、自定义上传、复杂权限树，用 `type: "custom"` + `#field-xxx` 插槽。

## 5. 动态路由

后端 seed 的 `component` 必须能命中前端真实路径。

如果页面路径为：

```text
src/modules/article/articleManage/index.vue
```

后端菜单建议：

```text
component: /article/articleManage
name: articleManage
path: /article/articleManage
```

同时要把页面加入 `src/app/router/dynamic.ts` 的 `import.meta.glob`：

```ts
const modules = import.meta.glob([
  "/src/modules/article/articleManage/index.vue",
]);
```

系统底座页面已经显式列出。新增业务模块时不要忘记补这里，否则后端菜单返回了，前端也找不到组件。

## 6. 权限按钮

页面操作按钮使用 `AuthButton`。

```vue
<AuthButton action="create">新增</AuthButton>
<AuthButton action="edit">编辑</AuthButton>
<AuthButton action="delete">删除</AuthButton>
```

后端权限码第三段会映射为按钮 action：

```text
article:record:create -> create
article:record:update -> edit
article:record:delete -> delete
```

特殊映射已在 `src/app/stores/auth.ts`：

- `update` -> `edit`
- `updatePermission` -> `authorizeMenu`
- `updateRole` -> `edit`

其他自定义按钮使用权限第三段，比如：

```text
system:user:resetPassword -> resetPassword
system:onlineUser:kick -> kick
system:user:unlock -> unlock
```

## 7. 页面验收

新增 CRUD 页面后至少执行：

```bash
pnpm type:check
pnpm build
pnpm lint:oxlint
```

浏览器验收：

- 菜单可见。
- 列表能加载。
- 搜索条件能传给后端。
- 新增、编辑、删除主流程可用。
- 没有按钮权限时按钮隐藏。
- 401 会跳登录，403 会提示无权限。

## 8. 常见约定

- 不新增旧网关前缀，不使用 `/auth-platform`。
- 不在 API 文件里拼 `/api/v1`。
- 不把旧字段作为主模型字段。
- 列表列宽要给操作列固定宽度。
- 表格内容尽量可扫描，避免大段说明文字塞进业务页。
- 页面第一屏就是管理功能，不做介绍型落地页。
- 图标优先使用 `lucide-vue-next`。

## 9. 推荐开发顺序

1. 后端 Prisma model + migration。
2. 后端 DTO/service/controller/module。
3. Seed 菜单和按钮权限。
4. 前端 types/api。
5. 前端 list page + drawer form。
6. `dynamic.ts` 注册页面组件。
7. 跑前后端校验。
8. 登录 admin 做联调验收。

小步叠加，每一步都能跑通，比一次堆完整模块更稳。
