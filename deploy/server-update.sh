#!/usr/bin/env sh
set -eu

BRANCH=${1:-master}
ENV_FILE="deploy/.env.production"

if [ ! -f "$ENV_FILE" ]; then
  echo "$ENV_FILE does not exist. Run deploy/server-init.sh first."
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Server working tree is not clean. Refusing to overwrite local changes."
  exit 1
fi

git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

docker compose \
  --env-file "$ENV_FILE" \
  -f deploy/docker-compose.yml \
  up -d --build --remove-orphans

docker compose \
  --env-file "$ENV_FILE" \
  -f deploy/docker-compose.yml \
  ps
