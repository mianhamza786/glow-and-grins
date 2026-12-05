# WhatsApp auto-receipt setup (Meta Cloud API)

After reception saves a visit, the app sends the receipt text + public link to the patient’s WhatsApp.

## 1. Create Meta WhatsApp app

1. Go to [Meta for Developers](https://developers.facebook.com/)
2. Create an app → add **WhatsApp** product
3. Open **WhatsApp → API Setup**
4. Copy:
   - **Phone number ID**
   - **Temporary access token** (or generate a permanent System User token for production)

## 2. Add env vars

### Local `.env.local` and Contabo `/var/www/glow-and-grins/.env.local`

```env
NEXT_PUBLIC_APP_URL=https://adminglowngrins.spinbox.games
WHATSAPP_ENABLED=true
WHATSAPP_ACCESS_TOKEN=paste-token-here
WHATSAPP_PHONE_NUMBER_ID=paste-phone-number-id-here
```

## 3. Redeploy on Contabo

```bash
cd /var/www/glow-and-grins
git pull
# edit .env.local with the WhatsApp keys
nano .env.local
npm ci
npm run build
pm2 restart glow-and-grins
```

## 4. Notes

- Patient phone is normalized for Pakistan (`03XX…` → `923XX…`).
- Public receipt link: `https://adminglowngrins.spinbox.games/r/{visitId}`
- Temporary Meta tokens expire (~24h). Use a **permanent System User token** for production.
- First messages to new numbers may require an approved **WhatsApp message template** if Meta blocks free-form text outside the 24h window. If send fails with a template error, create a template in Meta Business Manager and we can switch the code to templates.
