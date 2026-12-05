# Host Glow & Grins on Contabo (`adminglowngrins` subdomain)

Target URL example: `https://adminglowngrins.YOURDOMAIN.com`

Replace `YOURDOMAIN.com` everywhere with your real domain (the one whose DNS Contabo/your registrar controls).

---

## 1. Contabo VPS

1. In [Contabo](https://my.contabo.com/vps) create/open your VPS (Ubuntu 22.04 or 24.04).
2. Note the **public IP**.
3. SSH in:

```bash
ssh root@YOUR_CONTABO_IP
```

4. Run the one-time setup script (after you clone the repo), or install manually:

```bash
# Node 20
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt-get install -y nodejs nginx git certbot python3-certbot-nginx build-essential
npm install -g pm2
```

---

## 2. DNS (subdomain)

At your domain DNS panel (Contabo DNS / Cloudflare / Namecheap / etc.):

| Type | Name / Host              | Value             | TTL  |
|------|--------------------------|-------------------|------|
| A    | `adminglowngrins`        | `YOUR_CONTABO_IP` | 300  |

Full hostname becomes: **`adminglowngrins.YOURDOMAIN.com`**

Wait until it resolves:

```bash
ping adminglowngrins.YOURDOMAIN.com
```

---

## 3. Deploy the app

```bash
mkdir -p /var/www
cd /var/www
git clone https://github.com/mianhamza786/glow-and-grins.git
cd glow-and-grins

# Production env (never commit this file)
cp .env.example .env.local
nano .env.local
```

Set at least:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SESSION_SECRET=long-random-secret-at-least-32-characters
```

Then:

```bash
npm ci
npm run build
pm2 start ecosystem.config.cjs
pm2 save
pm2 startup
# run the command pm2 prints (enables start on reboot)
```

Check: `http://YOUR_CONTABO_IP:3000` (optional; firewall may block 3000 — Nginx is preferred).

---

## 4. Nginx for subdomain

```bash
nano /etc/nginx/sites-available/adminglowngrins
```

Paste contents of `deploy/nginx-adminglowngrins.conf`, replacing `adminglowngrins.YOURDOMAIN.com`.

```bash
ln -sf /etc/nginx/sites-available/adminglowngrins /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx
```

Open firewall if used:

```bash
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw enable
```

Visit: `http://adminglowngrins.YOURDOMAIN.com`

---

## 5. Free HTTPS (Let's Encrypt)

```bash
certbot --nginx -d adminglowngrins.YOURDOMAIN.com
```

Then use: **`https://adminglowngrins.YOURDOMAIN.com`**

---

## 6. Update the site later

```bash
cd /var/www/glow-and-grins
git pull
npm ci
npm run build
pm2 restart glow-and-grins
```

---

## Checklist

- [ ] Contabo VPS IP known
- [ ] DNS A record `adminglowngrins` → Contabo IP
- [ ] `.env.local` with Supabase + SESSION_SECRET on server
- [ ] `npm run build` succeeds
- [ ] PM2 shows `glow-and-grins` online
- [ ] Nginx proxies the subdomain
- [ ] Certbot SSL installed

If you send your **Contabo IP** and full domain (e.g. `glowngrins.com`), the exact DNS + Nginx `server_name` lines can be filled in for you.
