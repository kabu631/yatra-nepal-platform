# Deploying Yatra Nepal

The platform has three parts:

```
Browser ──► Website (Next.js, apps/web) ──► API (NestJS, apps/api) ──► PostgreSQL
                   ▲                               │
                   └──── "refresh these pages" ────┘   (REVALIDATE_SECRET)
                                                   └──► uploads folder (photos)
```

- The **website** renders pages and caches them. When an admin edits a trip, page,
  post or hero image, the API tells the website to refresh the affected pages at once.
- The **API** owns all data, prices and payments. Uploaded photos are files in its
  uploads folder, served at `/uploads/…` — this folder must live on persistent storage.
- **PostgreSQL** holds everything else.

There are two supported ways to run it: **Vercel + Railway** (what the GitHub
workflows in `.github/` are set up for) or **one server with Docker Compose**.

---

## 1. Before you launch

Work through this list whichever option you choose.

**Secrets** — generate each with `openssl rand -base64 48`:

- [ ] `JWT_SECRET` (API). The API refuses to start in production with a short or placeholder value.
- [ ] `REVALIDATE_SECRET` — the **same** value on the API and the website.
- [ ] Database password.

**Payments** (API):

- [ ] Live keys for eSewa, Khalti, ConnectIPS and Stripe, with their production URLs
      (`epay.esewa.com.np`, `khalti.com`, the ConnectIPS production endpoint). All four
      blocks in `apps/api/.env.example` must be filled in — the API won't start without them.
- [ ] `ENABLE_FAKE_PAYMENTS=false` and `ENABLE_MOCK_SUPPLIERS=false` on the API, and
      `NEXT_PUBLIC_ENABLE_FAKE_PAYMENTS=false` on the website.
- [ ] Payment return URLs (`ESEWA_SUCCESS_URL`, `KHALTI_RETURN_URL`, …) point to
      `https://<your-site>/payments/result`. Stripe's default does this automatically.

How payments are routed: eSewa, Khalti and ConnectIPS settle in rupees, so they are
offered only for NPR bookings (the API also refuses them for USD bookings). Card
payments go through Stripe's hosted checkout and work for USD and NPR.

**Email** (API): without it, travellers get no password-reset links or booking confirmations.

- [ ] `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` from your mail provider, and a
      `MAIL_FROM` address on your own domain (set up SPF/DKIM there so mail isn't marked spam).
- [ ] `MAIL_ADMIN_TO` — the inbox that receives contact-form messages (replies go straight
      to the traveller). Messages are also listed in Admin → Messages.
- [ ] Test it: use "Forgot password" on the live site and check the email arrives.

**Business details** (website build variables): `NEXT_PUBLIC_SITE_URL` (your https
address — also turns on HSTS), `NEXT_PUBLIC_CONTACT_EMAIL`, `_PHONE`, `_STREET`,
optional `_WHATSAPP` and social links. Until set, the site shows sample contact details.

**Content** (Admin → Pages, after first login):

- [ ] Contact page — set your office on the map (Admin → Pages → Contact → "Map on the contact page").
- [ ] Terms, Privacy, Refund and Cookie policies — have them reviewed for your business.
      The starter FAQ mentions refund timings and payment security; check they are true for you.
- [ ] Gallery intro text.

**Data**: create the first admin with the seed (below). `SEED_SAMPLE_DATA=false`
creates only the admin; otherwise sample suppliers, trips and dates are added too —
fine for a soft launch, but hide or edit them in Admin → Catalogue before going live.

**Optional**: `NEXT_PUBLIC_GA_ID` for Google Analytics 4. It loads only for visitors
who choose "Accept all" in the cookie notice.

---

## 2. Option A — Vercel (website) + Railway (API and database)

### API on Railway

1. Create a project with a **PostgreSQL** database.
2. Add a service from this repository and set **Dockerfile path** to
   `apps/api/Dockerfile` (build context: repository root).
3. Add a **volume** mounted at `/data/uploads` (photos and hero images live there).
4. Variables: everything from `apps/api/.env.example`, plus
   - `DATABASE_URL` — from the Railway database
   - `NODE_ENV=production`, `TRUST_PROXY=1`
   - `WEB_ORIGIN=https://yatranepal.com,https://www.yatranepal.com` (all site addresses)
   - `API_URL=https://api.yatranepal.com` (this service's public address; used in photo URLs)
   - `REVALIDATE_SECRET`, `JWT_SECRET`
5. Migrations: the `Deploy` workflow runs `prisma migrate deploy` when the
   `RAILWAY_TOKEN` and `DATABASE_URL` repository secrets are set. To run them by hand:
   ```bash
   cd apps/api && DATABASE_URL="postgresql://…" npx prisma migrate deploy
   ```
6. First admin (once):
   ```bash
   cd apps/api
   DATABASE_URL="postgresql://…" SEED_ADMIN_EMAIL=you@yourcompany.com \
   SEED_ADMIN_PASSWORD='a-strong-one-time-password' SEED_SAMPLE_DATA=false npx prisma db seed
   ```
   Sign in, then change the password from the site.

### Website on Vercel

1. Import the repository, set **Root Directory** to `apps/web` and keep
   "Include files outside the root directory" enabled (it's an npm workspace).
2. Environment variables (Production):
   - `NEXT_PUBLIC_API_URL=https://api.yatranepal.com`
   - `NEXT_PUBLIC_SITE_URL=https://yatranepal.com`
   - `REVALIDATE_SECRET` (same as the API)
   - `NEXT_PUBLIC_ENABLE_FAKE_PAYMENTS=false`, contact details, optional `NEXT_PUBLIC_GA_ID`
3. Deploy. Pages are pre-built with live data at build time, so the API must be up first.
   If the build can't find `@yatra/shared`, set the Build Command to
   `cd ../.. && npm run build:shared && cd apps/web && next build`.

---

## 3. Option B — one server with Docker Compose

Requires Docker with Compose v2.24+ on a Linux server.

```bash
cp .env.example .env                               # fill in secrets and addresses
cp apps/api/.env.example apps/api/.env.production  # payment keys etc. (DATABASE_URL etc. are set by compose)
docker compose up -d --build
```

Compose starts PostgreSQL, applies migrations (`migrate` service), then starts the API
(port 4000) and the website (port 3000). Photos are stored in the `uploads` volume and
the database in `pgdata`.

Create the first admin:

```bash
docker compose run --rm -e SEED_ADMIN_EMAIL=you@yourcompany.com \
  -e SEED_ADMIN_PASSWORD='a-strong-one-time-password' -e SEED_SAMPLE_DATA=false \
  migrate sh -c "cd apps/api && npx prisma db seed"
```

**HTTPS**: put a reverse proxy in front. With [Caddy](https://caddyserver.com) this is
all you need (certificates are automatic):

```
yatranepal.com, www.yatranepal.com {
  reverse_proxy localhost:3000
}
api.yatranepal.com {
  reverse_proxy localhost:4000
}
```

Then set in `.env`: `SITE_URL=https://yatranepal.com`, `API_PUBLIC_URL=https://api.yatranepal.com`,
and rebuild the website (`docker compose up -d --build web`) — public addresses are
compiled into it.

**Trying it locally**: the defaults in `.env.example` work on your own machine —
open <http://localhost:3000>. The API is reached at `http://api.localhost:4000`
(Chrome and Firefox resolve `*.localhost` automatically).

---

## 4. Environment variables

### API (`apps/api`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `JWT_SECRET` | yes | Signs sign-in tokens; 32+ random characters in production |
| `NODE_ENV` | yes | `production` in production |
| `WEB_ORIGIN` | yes | Site address(es) allowed to call the API, comma-separated |
| `API_URL` | yes | Public API address; uploaded photo URLs are built from it |
| `REVALIDATE_SECRET` | yes | Shared with the website so edits refresh pages instantly |
| `UPLOADS_DIR` | recommended | Folder for photos — a persistent volume (`/data/uploads` in Docker) |
| `TRUST_PROXY` | behind a proxy | Number of proxies in front, for correct client IPs and rate limits |
| `WEB_INTERNAL_URL` | optional | Private address of the website (e.g. `http://web:3000`) |
| `ESEWA_*`, `KHALTI_*`, `CONNECTIPS_*`, `STRIPE_SECRET_KEY` | yes | Payment gateways |
| `STRIPE_SUCCESS_URL`, `STRIPE_CANCEL_URL` | optional | Override Stripe return pages |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | yes | Outgoing email; without `SMTP_HOST` emails are only logged |
| `SMTP_SECURE` | optional | `true` for port 465; decided from the port when empty |
| `MAIL_ADMIN_TO` | recommended | Inbox that receives contact-form messages |
| `ENABLE_FAKE_PAYMENTS`, `ENABLE_MOCK_SUPPLIERS` | — | `false` in production |
| `JWT_EXPIRES_IN`, `PORT` | optional | Defaults `7d`, `4000` |

### Website (`apps/web`)

`NEXT_PUBLIC_*` values are compiled into the site — change them, then rebuild.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | yes | Public API address |
| `NEXT_PUBLIC_SITE_URL` | yes | Canonical https address (SEO, sitemap, HSTS) |
| `REVALIDATE_SECRET` | yes | Same as the API |
| `API_INTERNAL_URL` | optional | Private API address for server-side requests |
| `NEXT_PUBLIC_CONTACT_*`, `NEXT_PUBLIC_SOCIAL_*` | recommended | Business details |
| `NEXT_PUBLIC_GA_ID` | optional | Google Analytics 4, consent-gated |
| `NEXT_PUBLIC_IMAGE_HOSTS` | optional | Extra image CDNs to optimise |
| `NEXT_PUBLIC_ENABLE_FAKE_PAYMENTS` | — | `false` in production |

---

## 5. Running it

- **Health checks**: API `GET /health`; website `GET /robots.txt`. Both Docker images
  include a `HEALTHCHECK`.
- **Updates**: deploy the new code; migrations run before the API starts (Compose) or in
  the Deploy workflow (Railway). Take a database backup first and read any new files in
  `apps/api/prisma/migrations` before deploying them.
- **Backups** — two things to back up daily:
  ```bash
  docker compose exec db pg_dump -U yatra yatra_nepal | gzip > db-$(date +%F).sql.gz
  docker run --rm -v yatra-nepal_uploads:/u -v "$PWD":/b alpine tar czf /b/uploads-$(date +%F).tgz -C /u .
  ```
  On Railway, enable database backups and snapshot the uploads volume.
- **Logs**: `docker compose logs -f api web`.

### After each deploy, check

1. The home page loads with trips and photos.
2. Sign in to `/admin`, edit a trip's price and confirm the trip page updates within a few seconds
   (if not, `REVALIDATE_SECRET` or `WEB_ORIGIN`/`WEB_INTERNAL_URL` is wrong).
3. Upload a photo in Admin → Hero images and check it appears on the home page.
4. Make a small real booking with each payment method you offer, then cancel/refund it —
   the booking confirmation email should arrive (if not, check the API log for `MailService`).
