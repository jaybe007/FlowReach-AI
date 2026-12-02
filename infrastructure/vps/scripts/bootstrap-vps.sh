#!/usr/bin/env bash
# =================================================================================================
# FLOWREACH AI - VPS BOOTSTRAP (Ubuntu 22.04 / 24.04). Run ONCE as root on a fresh server:
#   sudo bash infrastructure/vps/scripts/bootstrap-vps.sh
# Installs Docker, enables UFW (22/80/443 only), fail2ban, unattended security upgrades, swap,
# and creates a non-root `deploy` user for CI/CD.
# =================================================================================================
set -euo pipefail

if [[ $EUID -ne 0 ]]; then echo "Run as root (sudo)." >&2; exit 1; fi

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl gnupg ufw fail2ban unattended-upgrades git openssl rsync cron

# --- Docker Engine + Compose plugin (official repository) ---------------------------------------
if ! command -v docker >/dev/null 2>&1; then
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
  . /etc/os-release
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu ${VERSION_CODENAME} stable" \
    > /etc/apt/sources.list.d/docker.list
  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
fi
systemctl enable --now docker

# --- Firewall: only SSH + web -------------------------------------------------------------------
ufw default deny incoming
ufw default allow outgoing
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 443/udp
ufw --force enable

# --- Brute-force protection + automatic security updates ---------------------------------------
systemctl enable --now fail2ban
dpkg-reconfigure -f noninteractive unattended-upgrades || true

# --- Swap (2G) helps small VPS plans survive build spikes ---------------------------------------
if ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 2G /swapfile
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

# --- Non-root deploy user -----------------------------------------------------------------------
if ! id deploy >/dev/null 2>&1; then
  adduser --disabled-password --gecos "" deploy
fi
usermod -aG docker deploy
install -d -m 0755 -o deploy -g deploy /opt/flowreach
install -d -m 0700 -o deploy -g deploy /opt/flowreach/backups
install -d -m 0700 -o deploy -g deploy /home/deploy/.ssh
touch /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
chown -R deploy:deploy /home/deploy/.ssh

cat <<'EOF'

Bootstrap complete. Next steps:
  1. Add your CI deploy PUBLIC key to /home/deploy/.ssh/authorized_keys
  2. su - deploy ; git clone <your-repo-url> /opt/flowreach/app
  3. cd /opt/flowreach/app && bash infrastructure/vps/scripts/generate-env.sh app.yourdomain.com you@yourdomain.com
  4. bash infrastructure/vps/scripts/deploy.sh
  5. Install the backup cron:  crontab -e  and add:
       15 3 * * * /opt/flowreach/app/infrastructure/vps/scripts/backup.sh >> /opt/flowreach/backups/backup.log 2>&1
EOF
