# Trade Route Malayalam — Phase 1

Free Malayalam-first trading education site (EN/ML), ported from the approved v2 design.

Stack: Next.js 15 (App Router) · TypeScript · next-intl (`/en`, `/ml`) · Drizzle ORM + PostgreSQL 16 · Auth.js v5 (Google + email link) · Docker · GitHub Actions → ghcr.io → srv988590.

> Drizzle is used instead of Prisma: no engine binaries to download, plain SQL migrations in `drizzle/`, a single-file migrator in the image.

## Run locally (Windows, `D:\Websites\tradingview`)

```powershell
pnpm install
docker compose -f docker-compose.dev.yml up -d   # Postgres on localhost:5433
copy .env.example .env                           # then set AUTH_SECRET (and ADMIN_EMAIL)
pnpm db:migrate
pnpm db:seed
pnpm dev                                          # http://localhost:3000/en and /ml
```

Checks before every push: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

## What is in Phase 1

| Area | Where |
| --- | --- |
| Home (all v2 sections) | `src/app/[locale]/page.tsx`, `src/components/home/*` |
| Pages | `/about`, `/courses`, `/markets`, `/championship`, `/faq`, `/risk`, `/privacy`, `/terms`, `/login` |
| Admin: announcement bar, floating badge, ribbons | `/en/admin/announcements` (role `admin`) |
| Translations | `messages/en.json`, `messages/ml.json` (key parity is tested) |
| Feature flags | `src/lib/flags.ts` — `FEATURE_BROKERS`, `FEATURE_CHAMPIONSHIP_JOIN` (both off by default) |
| Championship config | `src/lib/championship.ts` — prize tiers are tested to sum to the pool |
| DB schema / migrations | `src/db/schema.ts`, `drizzle/` |
| Health | `GET /api/health` → `{"status":"ok","db":true}` |
| SEO | `sitemap.xml`, `robots.txt`, per-locale metadata, JSON-LD |

## Feature flags

The partner-broker section (Exness, Vantage) and the championship **Join** buttons are hidden until the legal review is done. To turn them on, set in the VPS `.env` and redeploy (no code change):

```
FEATURE_BROKERS=true
FEATURE_CHAMPIONSHIP_JOIN=true
BROKER_EXNESS_URL=https://...your referral link...
BROKER_VANTAGE_URL=https://...
```

## Deploy

See `docs/DEPLOY.md`. Deploys run only when the repo variable `DEPLOY_ENABLED=true` is set.
