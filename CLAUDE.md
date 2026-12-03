# Trade Route — notes for Claude Code

TOKEN RULE: concise commands, minimal output, reuse existing patterns, small diffs, inline comments only. Work autonomously; stop only before destructive commands.

## Project
- Free Malayalam-first trading education site, audience Kerala. Phase 1 = marketing site + auth + admin announcements + CI/CD.
- Next.js 15 App Router, next-intl (`/en`, `/ml`), Drizzle + Postgres 16, Auth.js v5. Plain CSS in `src/app/globals.css` (v2 design tokens).
- All strings live in `messages/en.json` + `messages/ml.json`; keep keys identical (tested).
- Feature flags in `src/lib/flags.ts`. Broker links and championship join stay OFF until the legal opinion.
- Championship prize tiers in `src/lib/championship.ts` must sum to the pool (tested).

## Commands
`pnpm dev` · `pnpm lint && pnpm typecheck && pnpm test && pnpm build` · `pnpm db:generate` after schema edits · `pnpm db:migrate` · `pnpm db:seed`

## Shared VPS rules (srv988590, 30+ live sites)
- Read-only checks before any change: `df -h`, `ss -tulpn`, `docker ps`, `pm2 list`, nginx grep.
- Touch only `/opt/traderoute` and `/etc/nginx/sites-available/traderoute`. `nginx -t` before reload.
- Never: `pm2 kill`, `docker system prune`, `rm -rf`, `git reset --hard`, `git push --force`.
- Any file created on the VPS (snapshots, diffs, backups, scratch) goes inside `/opt/traderoute` only — never `/tmp` or other folders. Overwrite instead of deleting; prefer `diff a <(cmd)` so no file is needed. No `rm` on the VPS.
- Deploys go through GitHub Actions + `scripts/deploy.sh` only. Verify the real page in a browser after deploy.

## Phases (all built)
1 site + auth + announcements · 2 courses/lessons/quizzes/certificates, live sessions, studies, dashboard, WhatsApp reminders · 3 paper-trading championship (`src/lib/paper*.ts`), leaderboard, KYC, payouts · 4 broker linking + commission CSV import (`FEATURE_BROKERS`).
Pure rules live in `src/lib/learn.ts`, `paper.ts`, `brokers.ts` and are unit-tested; public pages live in `src/app/[locale]/(site)/` (site chrome layout); admin under `/[locale]/admin/*` has its own console shell (`components/admin/AdminShell.tsx`, dashboard charts `charts.tsx` + `LineChart.tsx`, analytics visuals `analytics.tsx`; `/admin/analytics` = engagement, heatmap, cohorts, Kerala map, module performance). Timestamps are UTC wall-clock `timestamp` columns: group by IST only via `src/lib/admin-sql.ts` (`ist`, `istDay`) and reuses `src/lib/admin.ts` (guard + audit), UI kit `src/components/admin/ui.tsx`, pure helpers `src/lib/admin-utils.ts` (tested). Settings table = admin-editable links (env fallback). CSV exports: `/api/admin/export/{users,entries,certificates}`.
Cron: `/api/cron/prices` (1 min), `/api/cron/reminders` (5 min), `/api/cron/rank` (12 h), header `X-Cron-Key`.
