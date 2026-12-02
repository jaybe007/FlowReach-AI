# FlowReach AI - Single-VPS Deployment Guide

Run the full stack (Caddy auto-HTTPS, web, API, worker, PostgreSQL 16, Redis 7.2) on one Ubuntu VPS
with Docker Compose. No AWS account is required.

## Requirements
- Ubuntu 22.04/24.04 VPS, **4 vCPU / 8 GB RAM / 80 GB+ SSD** recommended (builds need RAM; 2 GB swap is added by the bootstrap script).
- A domain whose **A record** points to the VPS IP (needed for automatic Let's Encrypt certificates).
- SSH access as root (first time only).

## 1. Bootstrap the server (once)
```bash
ssh root@YOUR_VPS_IP
apt-get update && apt-get install -y git
git clone https://github.com/jaybe007/FlowReach-AI.git /opt/flowreach/app
bash /opt/flowreach/app/infrastructure/vps/scripts/bootstrap-vps.sh
chown -R deploy:deploy /opt/flowreach
```
This installs Docker, enables UFW (22/80/443 only), fail2ban, automatic security updates and a `deploy` user.

> The repository is private or public? If private, add a read-only **deploy key** to the repo and clone over SSH instead.

## 2. Create the environment file (as `deploy`)
```bash
su - deploy
cd /opt/flowreach/app
bash infrastructure/vps/scripts/generate-env.sh app.yourdomain.com you@yourdomain.com
nano infrastructure/vps/.env.vps      # set SMTP_* and any optional integration keys
```
`generate-env.sh` creates strong random values for every secret, including the **six mandatory 32-byte encryption keys**.
**Copy `.env.vps` to a password manager immediately.** Losing the encryption keys makes stored credentials unrecoverable.

## 3. First deploy
```bash
bash infrastructure/vps/scripts/deploy.sh
```
It builds the images, applies all Prisma migrations, starts the stack and verifies `https://<domain>/api/v1/health`.

## 4. Backups (do not skip)
```bash
crontab -e
# add:
15 3 * * * /opt/flowreach/app/infrastructure/vps/scripts/backup.sh >> /opt/flowreach/backups/backup.log 2>&1
```
Backups are AES-256 encrypted when `BACKUP_PASSPHRASE` is set and kept for `BACKUP_RETENTION_DAYS`.
Set `BACKUP_RSYNC_TARGET` or `BACKUP_RCLONE_TARGET` for an **off-server copy**; a backup on the same disk is not a backup.
Restore (destructive, asks for confirmation): `bash infrastructure/vps/scripts/restore.sh <file>`. Rehearse a restore on a staging server.

## 5. Deploy updates
- Manually on the server: `GIT_REF=v2.22.0 bash infrastructure/vps/scripts/deploy.sh`
- From GitHub: **Actions -> "FlowReach AI - Continuous Delivery (Single VPS)" -> Run workflow**. Required GitHub setup:
  - Environment `vps` (optionally with required reviewers)
  - Secrets: `VPS_HOST`, `VPS_USER` (`deploy`), `VPS_SSH_KEY` (private key), `VPS_KNOWN_HOSTS` (`ssh-keyscan -t ed25519 YOUR_VPS_IP`)

## Useful commands
```bash
cd /opt/flowreach/app
C="docker compose --env-file infrastructure/vps/.env.vps -f infrastructure/vps/docker-compose.vps.yml"
$C ps                 # status
$C logs -f api        # logs (api | worker | web | caddy | postgres | redis)
$C restart api
```

## Security notes
- Only Caddy publishes ports (80/443). PostgreSQL and Redis live on an internal Docker network and are not reachable from the internet.
- `.env.vps` is git-ignored and `chmod 600`; never commit it.
- Keep SSH key-only (disable password auth in `/etc/ssh/sshd_config`) and keep the VPS patched.
- A single VPS is a single point of failure. For higher availability, move PostgreSQL to a managed database and add a second app server behind a load balancer.
- The AWS workflows (`cd-staging.yml`, `cd-production.yml`) remain in the repo; they are unused (and will fail without AWS secrets) if you deploy only to a VPS.
