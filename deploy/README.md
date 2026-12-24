# Docker 一键部署

生产环境由 Docker Compose 统一管理：

- Vue 前端 + Nginx
- NestJS 后端
- PostgreSQL
- Redis
- MinIO

PostgreSQL 使用服务器 `5432`，Redis 使用 `16379`。MinIO S3 API 使用服务器 `19001`，管理控制台使用 `19002`。业务入口默认使用服务器 `80` 端口。

## 首次部署

服务器需要预先安装 Git、Docker、Docker Compose 插件和 OpenSSL，并在云安全组或防火墙放行 TCP `80`、`5432`、`16379`、`19001`、`19002`。其中 `5432`、`16379` 应只允许开发机器的公网 IP 访问。

```bash
sudo mkdir -p /opt/aster-admin
sudo chown -R $USER:$USER /opt/aster-admin
git clone -b master https://github.com/misinics/aster-admin.git /opt/aster-admin
cd /opt/aster-admin
sh deploy/server-init.sh http://服务器IP
```

初始化脚本会：

1. 自动生成 PostgreSQL、Redis、JWT、MinIO 和管理员随机密码。
2. 保存到不会提交 Git 的 `deploy/.env.production`。
3. 构建前后端镜像。
4. 执行 Prisma migrations，并幂等同步系统管理员、角色和菜单，不会清理自定义菜单。
5. 创建 MinIO bucket。
6. 启动整套服务。

如需手动重新同步管理员、角色和菜单，可执行：

```bash
docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml run --rm backend npm run prisma:seed
```

执行前必须在 `deploy/.env.production` 设置高强度 `SEED_ADMIN_PASSWORD`，并确认 `SEED_ADMIN_PHONE` 是系统管理员登录手机号。

邮箱找回密码还需要填写同一文件中的 `SMTP_USER`、`SMTP_PASS` 和 `SMTP_FROM`。修改后重新执行 Docker Compose 更新命令即可生效。

生产配置在服务器：

```text
/opt/aster-admin/deploy/.env.production
```

如果使用域名或修改端口，编辑该文件后执行：

```bash
cd /opt/aster-admin
docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml up -d --build
```

## 后续一键更新

本机 PowerShell 执行：

```powershell
.\deploy\publish.ps1 `
  -Server 服务器IP `
  -User SSH用户名 `
  -AppPath /opt/aster-admin `
  -CommitMessage "feat: update admin foundation"
```

脚本会自动：

1. `git add -A`
2. 有改动时创建提交
3. 推送当前分支到 `origin`
4. SSH 登录服务器
5. 服务器执行 `git pull --ff-only`
6. 重建并滚动更新容器

## 本地开发连接服务器数据

服务器启动成功后，在本机 PowerShell 执行：

```powershell
.\deploy\sync-local-env.ps1 -Server 服务器IP -User root
```

输入服务器 SSH 密码后，脚本会读取服务器生产环境配置，并生成不会提交到 Git 的 `admin/.env`。本地后端随后会直接连接服务器 PostgreSQL、Redis 和 MinIO；前端仍访问本地后端 `http://localhost:8000`。

SSH 使用非默认端口或密钥时：

```powershell
.\deploy\publish.ps1 `
  -Server 服务器IP `
  -User deploy `
  -SshPort 2222 `
  -IdentityFile "$HOME\.ssh\aster-admin" `
  -AppPath /opt/aster-admin
```

## 常用运维命令

```bash
cd /opt/aster-admin

docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml ps
docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml logs -f backend frontend
docker compose --env-file deploy/.env.production -f deploy/docker-compose.yml restart backend frontend
```

MinIO 地址：

```text
S3 API: http://服务器IP:19001
管理控制台: http://服务器IP:19002
```

## 数据持久化

以下 Docker volumes 不会因应用更新而删除：

- `aster-admin_postgres-data`
- `aster-admin_redis-data`
- `aster-admin_minio-data`

不要在更新脚本中执行 `docker compose down -v`。
