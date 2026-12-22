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

Create an API key in n8n under **Settings → n8n API**, then run this from the project folder in PowerShell:

```powershell
$env:N8N_API_KEY = "your key"
```

```powershell
node n8n-workflows/import-all.mjs https://<your-n8n-service>.up.railway.app
```

Run it again after a change to the templates. Workflows that are switched on are left alone unless you add `--force`.

### Ready to switch on

These only talk to the Varkaya API. They need `WEBHOOK_SECRET` and `VARKAYA_API_URL` in n8n, and nothing else. Results appear under **Notifications** in the admin panel.

| Workflow | What it does |
|---|---|
| `05-monthly-finance-report` | Creates last month's finance report on the 1st |
| `08-cod-verification` | Flags cash on delivery orders that nobody handled within 24 hours |
| `10-payment-reminder` | **Cancels** JazzCash and EasyPaisa orders that are unpaid after 24 hours. The customer gets an email and the stock comes back |
| `11-low-stock-alerts` | Lists products that are running out, every morning |
| `12-daily-sales-summary` | Sales summary every evening |

### Not finished: these need accounts first

The nodes that would post, send or read something in these workflows are empty placeholders ("No Operation"). Switched on as they are, they do nothing useful. Replace each placeholder with the real node after you have the account.

| Workflow | Needs |
|---|---|
| `01`, `15`, `18` posts and stories | Meta Graph API (a Meta app with review for publishing) |
| `02` replies to comments and messages | Meta Graph API and WhatsApp Business API |
| `03`, `16` competitors and trends | A data source, for example Apify |
| `06` advertising costs | Meta Marketing API, Google Ads API, TikTok Ads API. Until then, enter the costs under Finance → Expenses |
| `07`, `09`, `17` WhatsApp messages | WhatsApp Business API with approved message templates |
| `13` abandoned carts | A PostgreSQL credential for the Varkaya database (read only), SMTP, and the promotion code COMEBACK10 |
| `14` welcome emails | SMTP, and the promotion code WELCOME15 |
| `19` engagement numbers | Meta Graph API |

`04-order-notification` was replaced by `07` and is not imported. n8n allows only one active workflow for each webhook address.

Customers already get emails for new orders and status changes from the API itself, and new orders already appear under Notifications. n8n is not needed for that.

### Environment variables for webhooks

| Service | Variable | Value |
|---|---|---|
| API | `WEBHOOK_SECRET` | A long random text |
| API | `N8N_WEBHOOK_URL` | `http://n8n.railway.internal:5678` |
| n8n | `WEBHOOK_SECRET` | The same text as on the API |
| n8n | `VARKAYA_API_URL` | `https://varkayaapi-production.up.railway.app` |
| n8n | `N8N_BLOCK_ENV_ACCESS_IN_NODE` | `false`. n8n 2 blocks variables in workflows by default, and the workflows need the two above |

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
