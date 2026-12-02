#!/usr/bin/env bash
# =================================================================================================
# FLOWREACH AI - RESTORE A BACKUP INTO POSTGRES (DESTRUCTIVE: replaces current data).
#   bash infrastructure/vps/scripts/restore.sh /opt/flowreach/backups/flowreach-flowreach-<stamp>.dump[.enc]
# Stops api/worker, restores into the running postgres container, then restarts them.
# Rehearse on a staging server regularly: an untested backup is not a backup.
# =================================================================================================
set -euo pipefail

FILE="${1:?Usage: restore.sh <backup-file.dump|.dump.enc>}"
[[ -f "$FILE" ]] || { echo "File not found: $FILE" >&2; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VPS_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$VPS_DIR/.env.vps"
COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$VPS_DIR/docker-compose.vps.yml")
get() { grep -E "^$1=" "$ENV_FILE" | head -n1 | cut -d= -f2-; }
PGUSER="$(get POSTGRES_USER)"; PGDB="$(get POSTGRES_DB)"; PASSPHRASE="$(get BACKUP_PASSPHRASE)"

echo "WARNING: this REPLACES all data in database '${PGDB}'."
read -r -p "Type the database name to confirm: " CONFIRM
[[ "$CONFIRM" == "$PGDB" ]] || { echo "Aborted."; exit 1; }

TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT
if [[ "$FILE" == *.enc ]]; then
  [[ -n "$PASSPHRASE" ]] || { echo "BACKUP_PASSPHRASE is empty; cannot decrypt." >&2; exit 1; }
  BACKUP_PASSPHRASE_ENV="$PASSPHRASE" openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
    -pass env:BACKUP_PASSPHRASE_ENV -in "$FILE" -out "$TMP"
else
  cp "$FILE" "$TMP"
fi

echo ">> Stopping api and worker"
"${COMPOSE[@]}" stop api worker || true

echo ">> Restoring"
docker exec -i flowreach-postgres pg_restore -U "$PGUSER" -d "$PGDB" --clean --if-exists --no-owner --exit-on-error < "$TMP"

echo ">> Restarting api and worker"
"${COMPOSE[@]}" up -d api worker
echo "Restore complete."
