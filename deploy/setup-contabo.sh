#!/usr/bin/env bash
# Run ONCE on a fresh Contabo Ubuntu VPS (as root or with sudo).
# Usage: bash deploy/setup-contabo.sh
set -euo pipefail

echo "==> Updating packages"
apt-get update -y
apt-get upgrade -y

echo "==> Installing Node.js 20"
apt-get install -y curl ca-certificates gnupg
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs build-essential

echo "==> Installing Nginx, Git, Certbot, PM2"
apt-get install -y nginx git certbot python3-certbot-nginx
npm install -g pm2

echo "==> Done. Next steps:"
echo "1) DNS A record already needed: adminglowngrins.spinbox.games -> 169.58.150.94"
echo "2) git clone https://github.com/mianhamza786/glow-and-grins.git /var/www/glow-and-grins"
echo "3) Create /var/www/glow-and-grins/.env.local from .env.example"
echo "4) cd /var/www/glow-and-grins && npm ci && npm run build"
echo "5) Configure Nginx from deploy/nginx-adminglowngrins.conf"
echo "6) pm2 start ecosystem.config.cjs && pm2 save && pm2 startup"
echo "7) certbot --nginx -d adminglowngrins.spinbox.games"
