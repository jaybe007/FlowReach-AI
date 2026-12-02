#!/usr/bin/env bash
# =================================================================================================
# FLOWREACH AI - DEPLOY / UPDATE ON THE VPS (idempotent). Run as the `deploy` user from anywhere:
#   bash infrastructure/vps/scripts/deploy.sh            # deploy current checkout
#   GIT_REF=v2.22.0 bash infrastructure/vps/scripts/deploy.sh   # deploy a tag/branch (fetches first)
# Steps: optional git checkout -> pre-deploy DB backup -> build -> migrate -> up -> health verify.
# On a failed health check it exits non-zero WITHOUT touching data, and prints recent logs.
# =================================================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VPS_DIR="$(dirname "$SCRIPT_DIR")"
REPO_DIR="$(cd "$VPS_DIR/../.." && pwd)"
ENV_FILE="$VPS_DIR/.env.vps"
COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$VPS_DIR/docker-compose.vps.yml")

[[ -f "$ENV_FILE" ]] || { echo "Missing $ENV_FILE. Run scripts/generate-env.sh first." >&2; exit 1; }
if grep -q "CHANGE_ME" "$ENV_FILE"; then
  echo "ERROR: $ENV_FILE still contains CHANGE_ME placeholders." >&2; exit 1
fi

cd "$REPO_DIR"

if [[ -n "${GIT_REF:-}" ]]; then
  echo ">> Checking out ${GIT_REF}"
  git fetch --tags --prune origin
  git checkout --force "${GIT_REF}"
  # fast-forward when GIT_REF is a branch
  git pull --ff-only origin "${GIT_REF}" 2>/dev/null || true
fi
echo ">> Deploying commit $(git rev-parse --short HEAD)"

# Pre-deploy backup (skipped on the very first deploy when postgres is not running yet)
if docker ps --format '{{.Names}}' | grep -q '^flowreach-postgres$'; then
  echo ">> Pre-deploy database backup"
  bash "$SCRIPT_DIR/backup.sh" || echo "WARNING: backup failed; continuing (check disk/space)."
fi

echo ">> Building images"
"${COMPOSE[@]}" build

echo ">> Starting data services"
"${COMPOSE[@]}" up -d postgres redis

echo ">> Applying database migrations (prisma migrate deploy)"
"${COMPOSE[@]}" run --rm migrate

echo ">> Starting application"
"${COMPOSE[@]}" up -d --remove-orphans api worker web caddy

DOMAIN="$(grep -E '^DOMAIN=' "$ENV_FILE" | cut -d= -f2-)"
echo ">> Waiting for API health (container healthcheck)"
for i in $(seq 1 30); do
  status="$(docker inspect --format '{{.State.Health.Status}}' flowreach-api 2>/dev/null || echo starting)"
  if [[ "$status" == "healthy" ]]; then
    echo "API healthy."
    break
  fi
  if [[ "$i" -eq 30 ]]; then
    echo "ERROR: API did not become healthy. Recent logs:" >&2
    "${COMPOSE[@]}" logs --tail=80 api >&2
    exit 1
  fi
  sleep 5
done

echo ">> Verifying public endpoint https://${DOMAIN}/api/v1/health"
for i in $(seq 1 12); do
  if curl -fsS --max-time 10 "https://${DOMAIN}/api/v1/health" >/dev/null; then
    echo "Public health check OK. Deployment complete."
    docker image prune -f >/dev/null 2>&1 || true
    exit 0
  fi
  sleep 5
done
echo "WARNING: container is healthy but https://${DOMAIN}/api/v1/health is not reachable yet." >&2
echo "Check DNS (A record -> this server), firewall (80/443) and 'docker logs flowreach-caddy'." >&2
exit 1
