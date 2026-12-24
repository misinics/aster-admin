# Aster Admin UI

Aster Admin 的 Vue 3 管理后台前端。

## Stack

- Vue 3 + Vite + TypeScript
- Tailwind CSS v4
- shadcn-vue + reka-ui
- lucide-vue-next
- TanStack Query / Table / Form + Zod
- Pinia + Vue Router

## Scripts

```sh
pnpm install
pnpm dev
pnpm type:check
pnpm build
pnpm lint:oxlint
```

## Foundation

- `src/shared/layout`：后台布局、侧栏、顶部栏、面包屑、标签页
- `src/shared/api`：axios 请求 client、token/clientId 拦截、错误提示
- `src/shared/table/AdminDataTable.vue`：TanStack Table + shadcn-vue Table
- `src/shared/admin`：统一 toast/confirm 等后台交互基础能力
- `src/modules/system`：系统管理模块，接入真实接口
- `src/modules/login`、`src/modules/home`、`src/modules/error`：登录、工作台与错误页

样式约定：除 `src/assets/index.css` 中的 Tailwind 入口和主题变量外，不新增 SCSS/Sass，页面和组件样式全部使用 Tailwind class。详见 [docs/ui-style-guide.md](docs/ui-style-guide.md)。
