# Host Glow & Grins on Contabo

- **URL:** https://adminglowngrins.spinbox.games  
- **Server IP:** `169.58.150.94`  
- **Repo:** https://github.com/mianhamza786/glow-and-grins.git

---

## 1. DNS (do this first)

In the DNS panel for **spinbox.games**:

| Type | Name / Host              | Value          | TTL  |
|------|--------------------------|----------------|------|
| A    | `adminglowngrins`        | `169.58.150.94` | 300 |

Confirm:

```bash
ping adminglowngrins.spinbox.games
```

It should resolve to `169.58.150.94`.

---

## 2. SSH into Contabo

```bash
ssh root@169.58.150.94
```

---

## 3. Install stack (once)

```bash
apt-get update -y
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs nginx git certbot python3-certbot-nginx build-essential
npm install -g pm2
node -v   # should be v20.x
```

---

## 4. Deploy app

```bash
mkdir -p /var/www
cd /var/www
git clone https://github.com/mianhamza786/glow-and-grins.git
cd glow-and-grins

cp .env.example .env.local
nano .env.local
```

Put your real values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SESSION_SECRET=long-random-secret-at-least-32-characters
```

Build and start:

```bash
npm ci
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
# run the command pm2 prints
```

---

## 5. Nginx for subdomain

```bash
cp /var/www/glow-and-grins/deploy/nginx-adminglowngrins.conf /etc/nginx/sites-available/adminglowngrins
ln -sf /etc/nginx/sites-available/adminglowngrins /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

Optional firewall:

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
```

Test: http://adminglowngrins.spinbox.games

---

## 6. HTTPS

```bash
certbot --nginx -d adminglowngrins.spinbox.games
```

Live site: **https://adminglowngrins.spinbox.games**

---

## Update later

```bash
cd /var/www/glow-and-grins
git pull
npm ci
npm run build
pm2 restart glow-and-grins
```
