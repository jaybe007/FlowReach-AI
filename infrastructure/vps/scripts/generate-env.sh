#!/usr/bin/env bash
# =================================================================================================
# FLOWREACH AI - GENERATE infrastructure/vps/.env.vps WITH FRESH RANDOM SECRETS
#   bash infrastructure/vps/scripts/generate-env.sh <domain> <acme-email> [super-admin-email]
# Refuses to overwrite an existing .env.vps (so keys that encrypt stored data are never regenerated).
# =================================================================================================
set -euo pipefail

DOMAIN="${1:?Usage: generate-env.sh <domain> <acme-email> [super-admin-email]}"
ACME_EMAIL="${2:?Usage: generate-env.sh <domain> <acme-email> [super-admin-email]}"
ADMIN_EMAIL="${3:-$ACME_EMAIL}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VPS_DIR="$(dirname "$SCRIPT_DIR")"
ENV_FILE="$VPS_DIR/.env.vps"
TEMPLATE="$VPS_DIR/.env.vps.example"

if [[ -e "$ENV_FILE" ]]; then
  echo "ERROR: $ENV_FILE already exists. Not overwriting (encryption keys must stay stable)." >&2
  exit 1
fi

hex() { openssl rand -hex "$1"; }

umask 077
cp "$TEMPLATE" "$ENV_FILE"

set_var() { # set_var KEY VALUE  (values are hex/safe; use | as sed delimiter)
  sed -i "s|^${1}=.*|${1}=${2}|" "$ENV_FILE"
}

set_var DOMAIN "$DOMAIN"
set_var ACME_EMAIL "$ACME_EMAIL"
set_var SUPER_ADMIN_EMAIL "$ADMIN_EMAIL"
set_var EMAIL_FROM_ADDRESS "no-reply@${DOMAIN#*.}"
set_var POSTGRES_PASSWORD "$(hex 24)"
set_var REDIS_PASSWORD "$(hex 24)"
set_var JWT_ACCESS_SECRET "$(hex 32)"
set_var JWT_REFRESH_SECRET "$(hex 32)"
set_var AUDIT_HMAC_SECRET "$(hex 32)"
set_var WEBHOOK_SIGNING_SECRET "$(hex 32)"
set_var TAX_PROVIDER_ENCRYPTION_KEY "$(hex 32)"
set_var LICENCE_SIGNING_MASTER_KEY "$(hex 32)"
set_var PAYMENT_ENCRYPTION_KEY "$(hex 32)"
set_var WORKFLOW_CREDENTIAL_KEY "$(hex 32)"
set_var CONNECTOR_ENCRYPTION_KEY "$(hex 32)"
set_var TELEGRAM_CRYPTO_KEY "$(hex 32)"
set_var BACKUP_PASSPHRASE "$(hex 24)"
set_var SUPER_ADMIN_PASSWORD "$(hex 12)Aa1!"

chmod 600 "$ENV_FILE"
echo "Created $ENV_FILE (mode 600)."
echo
echo "IMPORTANT:"
echo "  1. Copy this file to a password manager / offline vault NOW. The 6 encryption keys and"
echo "     BACKUP_PASSPHRASE cannot be recovered if lost."
echo "  2. Edit SMTP_*, and any optional integration keys (Stripe, Paystack, OpenAI, ...)."
echo "  3. Point the DNS A record of ${DOMAIN} at this server BEFORE running deploy.sh."
