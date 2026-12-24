#!/usr/bin/env sh
set -eu

APP_URL=${1:-}

if [ -z "$APP_URL" ]; then
  echo "Usage: sh deploy/server-init.sh http://YOUR_SERVER_IP"
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Docker is not installed."
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "Docker Compose plugin is not available."
  exit 1
fi

if ! command -v openssl >/dev/null 2>&1; then
  echo "OpenSSL is not installed."
  exit 1
fi

ENV_FILE="deploy/.env.production"

if [ ! -f "$ENV_FILE" ]; then
  POSTGRES_PASSWORD=$(openssl rand -hex 24)
  REDIS_PASSWORD=$(openssl rand -hex 24)
  JWT_ACCESS_SECRET=$(openssl rand -hex 32)
  JWT_REFRESH_SECRET=$(openssl rand -hex 32)
  SEED_ADMIN_PASSWORD=$(openssl rand -base64 24 | tr -d '\n')
  MINIO_PASSWORD=$(openssl rand -hex 24)

  sed \
    -e "s|http://YOUR_SERVER_IP|$APP_URL|" \
    -e "s|CHANGE_POSTGRES_PASSWORD|$POSTGRES_PASSWORD|" \
    -e "s|CHANGE_REDIS_PASSWORD|$REDIS_PASSWORD|" \
    -e "s|CHANGE_JWT_ACCESS_SECRET|$JWT_ACCESS_SECRET|" \
    -e "s|CHANGE_JWT_REFRESH_SECRET|$JWT_REFRESH_SECRET|" \
    -e "s|CHANGE_SEED_ADMIN_PASSWORD|$SEED_ADMIN_PASSWORD|" \
    -e "s|CHANGE_MINIO_PASSWORD|$MINIO_PASSWORD|" \
    deploy/.env.production.example > "$ENV_FILE"

  chmod 600 "$ENV_FILE"
  echo "Created $ENV_FILE with random credentials."
else
  echo "Using existing $ENV_FILE."
fi

docker compose \
  --env-file "$ENV_FILE" \
  -f deploy/docker-compose.yml \
  up -d --build --remove-orphans

docker compose \
  --env-file "$ENV_FILE" \
  -f deploy/docker-compose.yml \
  ps

REDIS_PUBLIC_PORT=$(sed -n 's/^REDIS_PUBLIC_PORT=//p' "$ENV_FILE")
MINIO_API_PORT=$(sed -n 's/^MINIO_API_PORT=//p' "$ENV_FILE")
MINIO_CONSOLE_PORT=$(sed -n 's/^MINIO_CONSOLE_PORT=//p' "$ENV_FILE")

echo "Deployment completed: $APP_URL"
echo "PostgreSQL: 5432"
echo "Redis: $REDIS_PUBLIC_PORT"
echo "MinIO API: $APP_URL:$MINIO_API_PORT"
echo "MinIO console: $APP_URL:$MINIO_CONSOLE_PORT"
