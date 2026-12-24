# Backend CRUD Module Guide

本指南用于在当前 NestJS 后端里快速叠加新的管理后台 CRUD 模块。新增业务接口必须遵守 `/api/v1`、统一响应、RBAC 权限和分页协议。

## 目标结构

推荐一个业务模块保持下面结构：

```text
src/<module>
├── dto
│   └── <module>.dto.ts
├── <module>.controller.ts
├── <module>.module.ts
└── <module>.service.ts
```

如果是系统底座能力，放到 `src/system`；如果是独立业务域，单独建模块，例如 `src/article`、`src/member`。

## 1. Prisma Model

先在 `prisma/schema.prisma` 增加模型。

```prisma
model Article {
  id          String   @id @default(uuid())
  title       String
  summary     String?
  status      String   @default("DRAFT")
  sort        Int      @default(0)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  deletedAt   DateTime?
}
```

后台管理数据默认建议有：

- `id`
- 业务字段
- `sort`
- `createdAt`
- `updatedAt`
- `deletedAt`

软删除字段统一用 `deletedAt`，列表查询默认过滤 `deletedAt: null`。

生成并迁移：

```bash
npm run prisma:generate
npm run prisma:migrate
```

生产或已有迁移环境：

```bash
npm run prisma:deploy
```

## 2. DTO

在 `src/<module>/dto/<module>.dto.ts` 定义创建、更新、查询 DTO。

```ts
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsInt, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { PageQueryDto } from "../../core/dto/page-query.dto";

export class CreateArticleDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  title!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sort?: number;
}

export class UpdateArticleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  summary?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  sort?: number;
}

export class ArticleQueryDto extends PageQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  status?: string;
}
```

分页查询优先复用 `src/core/dto/page-query.dto.ts`。如果查询字段明显业务化，可以新增专用 query DTO，但仍保留 `page/pageSize` 协议。

## 3. Service

Service 负责拼装 Prisma 查询、分页、软删除和业务校验。

```ts
import { Injectable, NotFoundException } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { ArticleQueryDto, CreateArticleDto, UpdateArticleDto } from "./dto/article.dto";

@Injectable()
export class ArticleService {
  constructor(private readonly prisma: PrismaService) {}

  async page(query: ArticleQueryDto) {
    const where: Prisma.ArticleWhereInput = {
      deletedAt: null,
      title: query.title ? { contains: query.title, mode: "insensitive" } : undefined,
      status: query.status,
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.article.findMany({
        where,
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
        orderBy: [{ sort: "asc" }, { createdAt: "desc" }],
      }),
      this.prisma.article.count({ where }),
    ]);

    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async detail(id: string) {
    const item = await this.prisma.article.findFirst({ where: { id, deletedAt: null } });
    if (!item) {
      throw new NotFoundException("Article not found");
    }
    return item;
  }

  create(dto: CreateArticleDto) {
    return this.prisma.article.create({ data: dto });
  }

  update(id: string, dto: UpdateArticleDto) {
    return this.prisma.article.update({ where: { id }, data: dto });
  }

  delete(id: string) {
    return this.prisma.article.update({ where: { id }, data: { deletedAt: new Date() } });
  }
}
```

## 4. Controller

Controller 只负责路由、DTO、权限和调用 service。

```ts
import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { Permissions } from "../core/decorators/permissions.decorator";
import { ArticleService } from "./article.service";
import { ArticleQueryDto, CreateArticleDto, UpdateArticleDto } from "./dto/article.dto";

@ApiBearerAuth()
@ApiTags("article")
@Controller("articles")
export class ArticleController {
  constructor(private readonly article: ArticleService) {}

  @Permissions("article:record:list")
  @Get()
  page(@Query() query: ArticleQueryDto) {
    return this.article.page(query);
  }

  @Permissions("article:record:list")
  @Get(":id")
  detail(@Param("id") id: string) {
    return this.article.detail(id);
  }

  @Permissions("article:record:create")
  @Post()
  create(@Body() dto: CreateArticleDto) {
    return this.article.create(dto);
  }

  @Permissions("article:record:update")
  @Patch(":id")
  update(@Param("id") id: string, @Body() dto: UpdateArticleDto) {
    return this.article.update(id, dto);
  }

  @Permissions("article:record:delete")
  @Delete(":id")
  delete(@Param("id") id: string) {
    return this.article.delete(id);
  }
}
```

接口路径最终为：

```text
/api/v1/articles
```

不要在 controller 里重复写 `/api/v1`。

## 5. Module

```ts
import { Module } from "@nestjs/common";
import { SystemModule } from "../system/system.module";
import { ArticleController } from "./article.controller";
import { ArticleService } from "./article.service";

@Module({
  imports: [SystemModule],
  controllers: [ArticleController],
  providers: [ArticleService],
})
export class ArticleModule {}
```

在 `src/app.module.ts` 导入：

```ts
import { ArticleModule } from "./article/article.module";

@Module({
  imports: [ArticleModule],
})
export class AppModule {}
```

## 6. 权限与菜单 Seed

在 `prisma/seed.ts` 里新增菜单和按钮权限。菜单 `component` 必须对应前端真实模块路径。

示例权限：

```text
article:record:list
article:record:create
article:record:update
article:record:delete
```

按钮权限必须挂到对应菜单下，这样前端 `AuthButton action="create"` 才能根据权限显示。

常见 action 映射：

- `create` -> `*:create`
- `edit` -> `*:update`
- `delete` -> `*:delete`
- `authorizeMenu` -> `*:updatePermission`
- `resetPassword` -> `*:resetPassword`
- `kick` -> `*:kick`
- `unlock` -> `*:unlock`

Seed 后执行：

```bash
npm run prisma:seed
```

## 7. 数据权限

如果新模块需要按部门或本人过滤，优先复用 `src/system/data-scope.service.ts`，不要在业务模块里复制用户/角色/部门判断。模块需要在 `imports` 里引入 `SystemModule`。

常见做法：

```ts
constructor(
  private readonly prisma: PrismaService,
  private readonly dataScope: DataScopeService,
) {}
```

然后根据业务表字段选择：

- 表有 `ownerId`：可结合当前用户做本人数据过滤。
- 表有 `deptId`：可使用 `allowedDeptIds()` 限制部门范围。
- 表关联 `User`：可通过 `userWhere()` 过滤可见用户范围。

## 8. 日志与审计

普通 CRUD 请求会经过全局审计拦截器写操作日志。业务 service 不需要手写操作日志，除非是登录、安全、强退这类特殊行为。

## 9. 验证清单

每次新增 CRUD 后至少执行：

```bash
npm run format:check
npm run lint
npm run build
npm test
```

联调验收：

- 无 token 返回 401。
- 无权限返回 403。
- 列表分页返回 `{ items, page, pageSize, total }`。
- 新增、编辑、删除主流程可用。
- Seed 后菜单、按钮权限可见。

## 10. 命名约定

- 数据库模型：`Article`
- 模块目录：`article`
- Controller 路径：`articles`
- 权限前缀：`article:record`
- 前端组件路径：`/article/articleManage`

优先保持项目已有命名，不为了抽象而抽象。
