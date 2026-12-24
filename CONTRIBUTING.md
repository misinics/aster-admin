# 贡献指南

感谢你愿意为 Aster Admin 做出贡献！无论是修复 Bug、完善文档、补充测试还是新增功能，都非常欢迎。

## 开始之前

1. 先搜索 [Issues](https://github.com/misinics/aster-admin/issues)，确认问题或想法是否已经被讨论过。
2. 对于较大的功能或架构调整，建议先开 Issue 对齐方案，再开始编码。
3. 请遵守 [行为准则](CODE_OF_CONDUCT.md)。

## 本地开发

```bash
git clone https://github.com/misinics/aster-admin.git
cd aster-admin
```

后端：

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

前端：

```bash
cd ui
pnpm install
pnpm dev
```

## 提交规范

提交信息请遵循 [Conventional Commits](https://www.conventionalcommits.org/)：

```text
feat: 新功能
fix: 修复问题
docs: 文档变更
refactor: 重构
test: 测试相关
chore: 构建/工具链/依赖调整
```

## Pull Request 检查清单

- [ ] 已从最新 `master` 创建分支
- [ ] 后端：`npm run lint`、`npm run format:check`、`npm test`、`npm run build` 通过
- [ ] 前端：`pnpm type:check`、`pnpm build`、`pnpm lint:oxlint` 通过
- [ ] 涉及数据库变更时已补充 Prisma migration
- [ ] 涉及接口变更时已同步更新 Swagger 注解与文档
- [ ] 没有提交 `.env`、密钥、证书或生产数据
- [ ] PR 描述中说明了变更内容与验证方式

## 代码约定

- 后端接口统一使用 `/api/v1` 前缀与统一响应结构，权限使用 RBAC + 数据权限守卫。
- 前端页面样式使用 Tailwind class，不新增 SCSS/Sass；组件优先复用 `src/shared` 下的基础组件。
- 新增 CRUD 模块可参考 [后端指南](admin/docs/crud-module-guide.md) 与 [前端指南](ui/docs/crud-page-guide.md)。
