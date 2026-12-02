#!/usr/bin/env bash
# =================================================================================================
# FLOWREACH AI - POSTGRES BACKUP (custom-format pg_dump, optional AES-256 encryption, rotation,
# optional off-server copy via rsync or rclone).  Cron example (daily 03:15):
#   15 3 * * * /opt/flowreach/app/infrastructure/vps/scripts/backup.sh >> /opt/flowreach/backups/backup.log 2>&1
# =================================================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ENV_FILE="$(dirname "$SCRIPT_DIR")/.env.vps"
[[ -f "$ENV_FILE" ]] || { echo "Missing $ENV_FILE" >&2; exit 1; }

# Read only the variables we need (do not `source` the whole file: values may contain special chars)
get() { grep -E "^$1=" "$ENV_FILE" | head -n1 | cut -d= -f2-; }
PGUSER="$(get POSTGRES_USER)"; PGDB="$(get POSTGRES_DB)"
BACKUP_DIR="$(get BACKUP_DIR)"; BACKUP_DIR="${BACKUP_DIR:-/opt/flowreach/backups}"
RETENTION="$(get BACKUP_RETENTION_DAYS)"; RETENTION="${RETENTION:-14}"
PASSPHRASE="$(get BACKUP_PASSPHRASE)"
RSYNC_TARGET="$(get BACKUP_RSYNC_TARGET)"
RCLONE_TARGET="$(get BACKUP_RCLONE_TARGET)"

mkdir -p "$BACKUP_DIR"
chmod 700 "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
BASE="$BACKUP_DIR/flowreach-${PGDB}-${STAMP}.dump"

echo "[$(date -u +%FT%TZ)] Dumping database ${PGDB}"
docker exec flowreach-postgres pg_dump -U "$PGUSER" -d "$PGDB" --format=custom --no-owner > "$BASE"
[[ -s "$BASE" ]] || { echo "ERROR: dump is empty" >&2; rm -f "$BASE"; exit 1; }

OUT="$BASE"
if [[ -n "$PASSPHRASE" ]]; then
  # Passphrase passed via environment (never on the command line / process list)
  BACKUP_PASSPHRASE_ENV="$PASSPHRASE" openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt \
    -pass env:BACKUP_PASSPHRASE_ENV -in "$BASE" -out "${BASE}.enc"
  rm -f "$BASE"
  OUT="${BASE}.enc"
fi
chmod 600 "$OUT"
echo "[$(date -u +%FT%TZ)] Backup written: $OUT ($(du -h "$OUT" | cut -f1))"

# Off-server copy (strongly recommended: a backup on the same disk is not a backup)
if [[ -n "$RSYNC_TARGET" ]]; then
  rsync -a --partial "$OUT" "$RSYNC_TARGET/" && echo "Copied to rsync target."
fi
if [[ -n "$RCLONE_TARGET" ]]; then
  rclone copy "$OUT" "$RCLONE_TARGET" && echo "Copied to rclone target."
fi

# Rotation
find "$BACKUP_DIR" -maxdepth 1 -type f \( -name 'flowreach-*.dump' -o -name 'flowreach-*.dump.enc' \) \
  -mtime +"$RETENTION" -print -delete || true
echo "[$(date -u +%FT%TZ)] Backup complete."
