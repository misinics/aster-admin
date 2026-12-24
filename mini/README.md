# Aster Admin Mini

Aster Admin 的微信小程序端，基于 `uni-app + Vue 3 + Pinia + UnoCSS`。

## Commands

```bash
pnpm install
pnpm dev
pnpm build
pnpm type:check
```

## Auth

后端接口基准为 `VITE_API_BASE_URL`，本地默认指向：

```text
http://localhost:8000/api/v1
```

当前已接入：

- `POST /miniapp/auth/login`
- `POST /miniapp/auth/refresh`
- `POST /miniapp/auth/logout`
- `GET /miniapp/auth/me`
