# Aster Admin Backend

NestJS 11 backend for Aster Admin — an open-source admin foundation with RBAC, dynamic menus, department data scopes and system modules.

## Stack

- NestJS 11 + Fastify
- PostgreSQL + Prisma 7
- Redis + BullMQ
- JWT auth + permission guards
- Swagger/OpenAPI at `/api/v1/docs`
- Docker Compose for PostgreSQL, Redis, and MinIO

## Quick Start

```bash
cp .env.example .env
npm install
docker compose up -d
npm run prisma:generate
npm run prisma:deploy
npm run prisma:seed
npm run start:dev
```

Default local seed account (local development only):

- Phone: `13800000000`
- Password: `Admin123456!`

In production (`NODE_ENV=production`), `SEED_ADMIN_PASSWORD` must be set to a strong password or the seed script will refuse to run.

## API Shape

All endpoints use the `/api/v1` prefix and return:

```json
{
  "code": 0,
  "message": "ok",
  "data": {},
  "traceId": "..."
}
```

Pagination returns:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 20,
  "total": 0
}
```

## Modules

- `core`: config, health, response wrapper, exception filter, trace support.
- `auth`: login, refresh, logout, current user, route tree, JWT guards.
- `system`: users, roles, menus, departments, dictionaries, configs, logs.
- `file`: upload metadata with local and S3-compatible storage.
- `message`: notices and user messages.
- `job`: BullMQ-backed queue records and worker.
- `openapi`: third-party client app AK/SK management.
- `monitor`: health, cache and runtime monitoring.
- `miniapp`: WeChat mini program auth endpoints.

## Verification

```bash
npm run lint
npm run format:check
npm run build
npm test
```

## Formatting

Backend formatting uses `oxfmt`; linting uses `oxlint`.
