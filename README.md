# Aster Admin

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![NestJS](https://img.shields.io/badge/NestJS-11-e0234e.svg)](https://nestjs.com/)
[![Vue](https://img.shields.io/badge/Vue-3-42b883.svg)](https://vuejs.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2d3748.svg)](https://www.prisma.io/)

一个前后端一体的开源企业后台管理底座：**NestJS + Fastify + Prisma + PostgreSQL + Redis + Vue 3 + uni-app**。

后端以 `/api/v1` 为唯一接口基准，前端围绕动态菜单、RBAC 权限、部门数据权限和系统基础模块构建，适合作为中后台项目、管理系统、SaaS 控制台的起点。

## 特性

- **认证与会话**：手机号登录、图形验证码、JWT access/refresh token、在线用户、会话强退、账号锁定与解锁
- **权限模型**：RBAC + 部门数据权限（全部 / 本部门及子部门 / 本部门 / 仅本人 / 自定义）
- **动态菜单**：动态路由、按钮权限、菜单/角色/用户/部门/字典/参数配置管理
- **系统能力**：个人中心、修改资料、修改密码、管理员重置密码、账号安全策略、邮箱找回密码
- **审计日志**：操作日志、登录日志、日志详情
- **基础模块**：文件上传（本地 / S3 兼容存储）、站内消息、定时任务（BullMQ）、开放接口 AK/SK 管理、健康监控、缓存管理
- **多端支持**：Vue 3 管理后台 + uni-app 微信小程序端
- **开箱部署**：Docker Compose 一键拉起 PostgreSQL / Redis / MinIO 及完整前后端

## 技术栈

| 层 | 技术 |
| --- | --- |
| 后端 | NestJS 11、Fastify、Prisma 7、PostgreSQL、Redis、BullMQ、MinIO |
| 前端 | Vue 3、Vite、TypeScript、Pinia、Vue Router、Tailwind CSS、reka-ui、lucide-vue-next |
| 小程序 | uni-app、Vue 3、Pinia、UnoCSS |
| 工程化 | oxlint、oxfmt、Jest、Docker Compose |

## 项目结构

```text
aster-admin
├── admin   # NestJS 后端服务
├── ui      # Vue 3 管理后台前端
├── mini    # uni-app 微信小程序端
└── deploy  # Docker 一键部署脚本与文档
```

## 快速开始

### 环境要求

- Node.js 22+（推荐 24）
- npm（后端）/ pnpm（前端、小程序）
- Docker 与 Docker Compose

### 1. 启动后端

```bash
cd admin
cp .env.example .env
npm install
docker compose up -d
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
npm run start:dev
```

- 后端地址：<http://localhost:8000/api/v1>
- Swagger 文档：<http://localhost:8000/api/v1/docs>

本地默认种子账号（**仅用于本地开发**）：

```text
手机号：13800000000
密码：Admin123456!
```

### 2. 启动管理后台

```bash
cd ui
pnpm install
pnpm dev
```

访问 <http://127.0.0.1:5173>。

### 3. 启动小程序端（可选）

```bash
cd mini
pnpm install
pnpm dev
```

使用微信开发者工具导入 `mini/dist/dev/mp-weixin`。

## 配置说明

后端配置位于 `admin/.env`（由 `admin/.env.example` 复制），主要配置项：

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | PostgreSQL 连接串 |
| `REDIS_HOST` / `REDIS_PORT` / `REDIS_PASSWORD` | Redis 连接配置 |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | JWT 签名密钥，生产环境必须替换为随机值 |
| `SEED_ADMIN_PHONE` / `SEED_ADMIN_PASSWORD` | 初始化管理员账号；生产环境必须设置高强度密码 |
| `STORAGE_DRIVER` | 文件存储驱动：`local` 或 `s3` |
| `S3_*` | S3 / MinIO 兼容存储配置 |
| `SMTP_*` | 邮箱找回密码所需的 SMTP 配置 |
| `WECHAT_MINI_APP_ID` / `WECHAT_MINI_APP_SECRET` | 微信小程序登录配置 |

前端配置位于 `ui/.env*`，小程序配置位于 `mini/env/`。

> 请勿将真实的 `.env`、密钥、证书或生产数据提交到版本库。

## 接口约定

统一成功响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {},
  "traceId": "req-1"
}
```

分页数据：

```json
{
  "items": [],
  "page": 1,
  "pageSize": 20,
  "total": 0
}
```

认证请求头：

```text
Authorization: Bearer <accessToken>
```

## 权限模型

```text
User -> UserRole -> Role -> RoleMenu -> Menu.permission
```

角色数据范围：

- `ALL`：全部数据
- `DEPT_AND_CHILDREN`：本部门及子部门
- `DEPT`：本部门
- `SELF`：仅本人
- `CUSTOM`：自定义部门

## 常用命令

后端：

```bash
cd admin
npm run lint
npm run format:check
npm run build
npm test
```

前端：

```bash
cd ui
pnpm type:check
pnpm build
pnpm lint:oxlint
```

小程序：

```bash
cd mini
pnpm type:check
pnpm build
```

## 文档

- 后端新增 CRUD 模块：[admin/docs/crud-module-guide.md](admin/docs/crud-module-guide.md)
- 前端新增 CRUD 页面：[ui/docs/crud-page-guide.md](ui/docs/crud-page-guide.md)
- 前端样式规范：[ui/docs/ui-style-guide.md](ui/docs/ui-style-guide.md)
- Docker 部署与运维：[deploy/README.md](deploy/README.md)

## 部署

生产环境提供 Docker Compose 一键部署脚本，详见 [deploy/README.md](deploy/README.md)。

## 贡献

欢迎提交 Issue 和 Pull Request，参与前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md) 与 [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)。

安全问题请按 [SECURITY.md](SECURITY.md) 中的流程私下报告。

## 致谢

- 基础能力设计参考了 [ContiNew Admin](https://github.com/continew-org/contiaster-admin) 的后台底座思路
- 前端组件基于 [shadcn-vue](https://www.shadcn-vue.com/)、[reka-ui](https://reka-ui.com/)、[Tailwind CSS](https://tailwindcss.com/)

## License

[MIT](LICENSE)
