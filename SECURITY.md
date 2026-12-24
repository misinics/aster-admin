# 安全策略

## 支持的版本

我们只为最新的 `master` 分支提供安全更新。

## 报告漏洞

**请不要通过公开 Issue 报告安全漏洞。**

请通过 GitHub 的 [Private vulnerability reporting](https://github.com/misinics/aster-admin/security/advisories/new) 私下提交报告，并尽量包含以下信息：

- 漏洞类型与影响范围
- 复现步骤或概念验证
- 受影响的版本 / 提交
- 可能的修复建议（如有）

我们会尽快确认并回复，在修复发布前不会公开漏洞细节。

## 安全提示

- 部署到生产环境前，务必替换所有默认密钥与默认管理员密码。
- 不要将 `admin/.env`、`deploy/.env.production`、密钥、证书或生产数据提交到版本库。
- 生产环境请设置 `NODE_ENV=production` 和高强度的 `SEED_ADMIN_PASSWORD`。
- 建议在反向代理层启用 HTTPS，并限制数据库、Redis、MinIO 管理端口的公网访问。
