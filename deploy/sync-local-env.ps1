param(
  [Parameter(Mandatory = $true)]
  [string]$Server,

  [string]$User = "root",
  [string]$AppPath = "/opt/aster-admin",
  [int]$SshPort = 22
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$remoteCommand = "cd '$AppPath' && cat deploy/.env.production"
$remoteLines = & ssh -p $SshPort "${User}@${Server}" $remoteCommand

if ($LASTEXITCODE -ne 0) {
  throw "Failed to read deploy/.env.production from the server."
}

$values = @{}
foreach ($line in $remoteLines) {
  if (-not $line -or $line.StartsWith("#")) {
    continue
  }

  $separator = $line.IndexOf("=")
  if ($separator -le 0) {
    continue
  }

  $key = $line.Substring(0, $separator)
  $values[$key] = $line.Substring($separator + 1)
}

$requiredKeys = @(
  "APP_NAME",
  "POSTGRES_DB",
  "POSTGRES_USER",
  "POSTGRES_PASSWORD",
  "REDIS_PASSWORD",
  "REDIS_DB",
  "REDIS_PUBLIC_PORT",
  "JWT_ACCESS_SECRET",
  "JWT_REFRESH_SECRET",
  "JWT_ACCESS_EXPIRES_IN",
  "JWT_REFRESH_EXPIRES_IN",
  "SEED_ADMIN_PASSWORD",
  "SEED_ADMIN_PHONE",
  "MINIO_ROOT_USER",
  "MINIO_ROOT_PASSWORD",
  "MINIO_BUCKET",
  "MINIO_API_PORT",
  "MINIO_CONSOLE_PORT",
  "S3_REGION",
  "WECHAT_MINI_APP_ID",
  "WECHAT_MINI_APP_SECRET"
)

foreach ($key in $requiredKeys) {
  if (-not $values.ContainsKey($key)) {
    throw "Required server setting is missing: $key"
  }
}

$localEnv = @"
NODE_ENV=development
APP_NAME=$($values["APP_NAME"])
APP_PORT=8000
APP_URL=http://localhost:8000
API_PREFIX=/api/v1

DATABASE_URL=postgresql://$($values["POSTGRES_USER"]):$($values["POSTGRES_PASSWORD"])@${Server}:5432/$($values["POSTGRES_DB"])?schema=public
REDIS_HOST=$Server
REDIS_PORT=$($values["REDIS_PUBLIC_PORT"])
REDIS_PASSWORD=$($values["REDIS_PASSWORD"])
REDIS_DB=$($values["REDIS_DB"])

JWT_ACCESS_SECRET=$($values["JWT_ACCESS_SECRET"])
JWT_REFRESH_SECRET=$($values["JWT_REFRESH_SECRET"])
JWT_ACCESS_EXPIRES_IN=$($values["JWT_ACCESS_EXPIRES_IN"])
JWT_REFRESH_EXPIRES_IN=$($values["JWT_REFRESH_EXPIRES_IN"])
SEED_ADMIN_PASSWORD=$($values["SEED_ADMIN_PASSWORD"])
SEED_ADMIN_PHONE=$($values["SEED_ADMIN_PHONE"])

SMTP_HOST=$($values["SMTP_HOST"])
SMTP_PORT=$($values["SMTP_PORT"])
SMTP_SECURE=$($values["SMTP_SECURE"])
SMTP_USER=$($values["SMTP_USER"])
SMTP_PASS=$($values["SMTP_PASS"])
SMTP_FROM=$($values["SMTP_FROM"])

STORAGE_DRIVER=s3
LOCAL_UPLOAD_ROOT=uploads
S3_ENDPOINT=http://${Server}:$($values["MINIO_API_PORT"])
S3_PUBLIC_ENDPOINT=http://${Server}:$($values["MINIO_API_PORT"])
S3_REGION=$($values["S3_REGION"])
S3_BUCKET=$($values["MINIO_BUCKET"])
S3_ACCESS_KEY=$($values["MINIO_ROOT_USER"])
S3_SECRET_KEY=$($values["MINIO_ROOT_PASSWORD"])
S3_FORCE_PATH_STYLE=true

WECHAT_MINI_APP_ID=$($values["WECHAT_MINI_APP_ID"])
WECHAT_MINI_APP_SECRET=$($values["WECHAT_MINI_APP_SECRET"])
"@

$envPath = Join-Path $root "admin/.env"
Set-Content -LiteralPath $envPath -Value $localEnv -Encoding utf8

Write-Host "Local backend environment updated: $envPath"
Write-Host "PostgreSQL: ${Server}:5432"
Write-Host "Redis: ${Server}:$($values["REDIS_PUBLIC_PORT"])"
Write-Host "MinIO: http://${Server}:$($values["MINIO_API_PORT"])"
