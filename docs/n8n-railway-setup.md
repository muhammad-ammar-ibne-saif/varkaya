# n8n Deployment on Railway

Deploy n8n as a standalone Railway service connected to the existing Varkaya PostgreSQL database.

## Architecture

```
Railway Project
├── Varkaya API (existing, https://varkayaapi-production.up.railway.app)
├── PostgreSQL (existing, shared instance)
│   ├── varkaya DB (used by API)
│   └── n8n DB (created below)
└── n8n (new service)
```

## Step 1: Create the n8n Database

n8n needs its own database on the existing PostgreSQL instance. Connect to the Railway Postgres and run:

```sql
CREATE DATABASE n8n;
```

**How to run this:**
1. Go to your Railway project → PostgreSQL service → **Data** tab
2. Open the **Query** tab or use the connection string with `psql`:
   ```bash
   psql "$DATABASE_URL" -c "CREATE DATABASE n8n;"
   ```
3. Or use Railway CLI:
   ```bash
   railway connect postgres
   # Then run: CREATE DATABASE n8n;
   ```

## Step 2: Create the n8n Service on Railway

### Option A: Deploy from Dockerfile (Recommended)

1. In your Railway project, click **+ New Service** → **GitHub Repo** → select the Varkaya repo
2. In the service settings:
   - Set **Root Directory** to `/` (project root)
   - Set **Config file** to `railway.n8n.toml` (this tells Railway to use `Dockerfile.n8n`)
3. Railway will build using `Dockerfile.n8n` which pulls `n8nio/n8n:latest`

### Option B: Deploy Docker Image Directly

1. In your Railway project, click **+ New Service** → **Docker Image**
2. Enter image: `n8nio/n8n:latest`

## Step 3: Set Environment Variables

In the n8n service settings → **Variables**, add:

### Database Connection
Use Railway's internal networking for the Postgres host (reference variables from the Postgres service):

| Variable | Value |
|---|---|
| `DB_TYPE` | `postgresdb` |
| `DB_POSTGRESDB_HOST` | `${{Postgres.PGHOST}}` (Railway reference variable) |
| `DB_POSTGRESDB_PORT` | `${{Postgres.PGPORT}}` (Railway reference variable) |
| `DB_POSTGRESDB_DATABASE` | `n8n` |
| `DB_POSTGRESDB_USER` | `${{Postgres.PGUSER}}` (Railway reference variable) |
| `DB_POSTGRESDB_PASSWORD` | `${{Postgres.PGPASSWORD}}` (Railway reference variable) |

> **Note:** Railway reference variables (`${{ServiceName.VAR}}`) auto-resolve to the actual values at runtime. The service name must match your PostgreSQL service name in Railway (commonly `Postgres`). Check your Railway dashboard for the exact name.

### n8n Configuration

| Variable | Value |
|---|---|
| `N8N_HOST` | `0.0.0.0` |
| `N8N_PORT` | `5678` |
| `N8N_PROTOCOL` | `https` |
| `WEBHOOK_URL` | `https://<your-n8n-service>.up.railway.app/` |
| `N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE` | `true` |

> **Note:** Replace `<your-n8n-service>` with the actual Railway-generated domain. You can find this in your n8n service's **Settings** → **Networking** → **Public Networking** after enabling it.

### Timezone

| Variable | Value |
|---|---|
| `GENERIC_TIMEZONE` | `Asia/Karachi` |
| `TZ` | `Asia/Karachi` |

### Varkaya API

| Variable | Value |
|---|---|
| `VARKAYA_API_URL` | `https://varkayaapi-production.up.railway.app` |

## Step 4: Enable Public Networking

1. Go to your n8n service → **Settings** → **Networking**
2. Click **Generate Domain** under Public Networking
3. Copy the generated URL (e.g., `https://n8n-production-xxxx.up.railway.app`)
4. Update the `WEBHOOK_URL` environment variable to match this URL (with trailing `/`)

## Step 5: Deploy

Railway auto-deploys on push if connected to the GitHub repo. Otherwise:

```bash
# Using Railway CLI (from project root)
railway up --service n8n
```

## Step 6: Import Workflows

After n8n is running:

1. Open the n8n UI at the generated Railway URL
2. Create an account (first visit only)
3. Import the workflow templates from `n8n-workflows/`:

   **Social Media Automation:**
   - `01-social-media-auto-post.json` — Auto-post to Instagram + Facebook + WhatsApp (10am, 2pm, 7pm PKT)
   - `02-auto-reply-comments.json` — Auto-reply comments & DMs across IG/FB/WhatsApp with intent detection (Urdu + English)
   - `15-instagram-stories-reels.json` — Instagram & Facebook Stories automation (4x daily, context-aware content)
   - `17-whatsapp-catalog-broadcast.json` — WhatsApp catalog & broadcast (Mon/Thu new arrivals + deals)
   - `18-facebook-page-manager.json` — Facebook Page auto-posting (weekday vs weekend content)
   - `19-social-engagement-tracker.json` — Daily social media engagement analytics across all platforms

   **Market Intelligence:**
   - `03-competitor-trend-monitor.json` — Pakistan competitor & market monitor (weekly Monday 8am, 10 competitors)
   - `16-global-trends-monitor.json` — Global fashion & e-commerce trends (weekly Wednesday 9am)

   **Order Management (webhook-driven, fired by API events):**
   - `04-order-notification.json` *(superseded by #07 and #09)*
   - `07-order-confirmation-admin-alert.json` — Order confirmation + admin WhatsApp/Telegram alert
   - `08-cod-verification.json` — COD order follow-up with 24h auto-flag
   - `09-order-status-notifications.json` — Status update notifications (processing/shipped/delivered/cancelled)
   - `14-welcome-drip-sequence.json` — New customer welcome drip (Day 0/3/7/14)

   **Finance & Operations (schedule-driven):**
   - `05-monthly-finance-report.json` — Auto-generate monthly finance report (1st of every month)
   - `06-ad-spend-tracker.json` — Daily ad spend tracking from Meta + Google + TikTok → auto-logs to finance
   - `10-payment-reminder.json` — JazzCash/EasyPaisa payment reminders every 2h with 24h auto-cancel
   - `11-low-stock-alerts.json` — Daily 9am low stock alerts
   - `12-daily-sales-summary.json` — Daily 10pm sales summary
   - `13-abandoned-cart-recovery.json` — Hourly abandoned cart recovery emails

4. In each workflow, update any credential nodes and verify the API URL points to the production API

### Required Credentials

| Credential | Used By | Setup |
|---|---|---|
| Meta Graph API (Instagram + Facebook) | #01, #02, #15, #18, #19 | Meta Business Suite → App → instagram_basic, instagram_content_publish, pages_manage_posts, pages_read_engagement |
| WhatsApp Business API | #02, #07, #08, #09, #10, #17, #19 | Meta Business Suite → WhatsApp → Cloud API setup |
| Telegram Bot token | #03, #07, #09, #11, #12, #16 | @BotFather → /newbot → save token + admin chat_id |
| SMTP (already configured) | #13, #14 | Already in .env |
| Meta Marketing API (Ads) | #06 | Meta Business Suite → Ad Account → Marketing API access |
| Google Ads API (optional) | #06 | Google Ads → API Center → OAuth2 credentials |
| Google Sheets API (optional) | #03, #09, #16, #19 | Google Cloud Console → enable Sheets API |
| PostgreSQL (Varkaya DB) | #13 | Direct DB connection for cart queries |
| Apify / BrightData (optional) | #03, #16 | For web scraping competitors and trends |

### Code Changes for New Workflows

The following API changes support the webhook-driven workflows:

| File | Change |
|---|---|
| `apps/api/src/lib/n8n.ts` | New webhook helper: `fireN8nWebhook(path, payload)` |
| `apps/api/src/routes/checkout.ts` | Fires `varkaya-order` webhook after order creation |
| `apps/api/src/routes/orders.ts` | Fires `varkaya-order-status` webhook on status change; new `GET /pending-payments` endpoint |
| `apps/api/src/routes/customer-auth.ts` | Fires `varkaya-customer-registered` webhook on registration |
| `apps/api/src/routes/cart.ts` | New cart sync routes for abandoned cart tracking |
| `packages/database/prisma/schema.prisma` | New `Cart` model |
| `apps/web/src/lib/cart-context.tsx` | Syncs cart to server on customer login |

### Environment Variable for Webhooks

Add `N8N_WEBHOOK_URL` to your API service environment:

| Variable | Value |
|---|---|
| `N8N_WEBHOOK_URL` | `http://n8n.railway.internal:5678` (Railway internal URL) |

For local development, it defaults to `http://localhost:5678`.

## Complete Environment Variables Reference

```env
# Database
DB_TYPE=postgresdb
DB_POSTGRESDB_HOST=<railway-postgres-internal-host>
DB_POSTGRESDB_PORT=5432
DB_POSTGRESDB_DATABASE=n8n
DB_POSTGRESDB_USER=<railway-postgres-user>
DB_POSTGRESDB_PASSWORD=<railway-postgres-password>

# n8n Config
N8N_HOST=0.0.0.0
N8N_PORT=5678
N8N_PROTOCOL=https
WEBHOOK_URL=https://<your-n8n-service>.up.railway.app/
N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE=true

# Timezone
GENERIC_TIMEZONE=Asia/Karachi
TZ=Asia/Karachi

# Varkaya API
VARKAYA_API_URL=https://varkayaapi-production.up.railway.app
```

## Troubleshooting

### n8n can't connect to PostgreSQL
- Verify the Postgres reference variables resolve correctly (check Railway logs)
- Ensure the `n8n` database exists on the Postgres instance
- Check that Railway's internal networking is working (both services must be in the same project)

### Webhooks not working
- Ensure `WEBHOOK_URL` matches the public Railway domain exactly (with `https://` and trailing `/`)
- Verify public networking is enabled on the n8n service

### n8n UI not loading
- Check that `N8N_PORT` is `5678` and Railway is routing to that port
- Look at deploy logs for startup errors
