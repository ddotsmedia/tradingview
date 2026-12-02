# Deploying to srv988590

Every build happens in GitHub Actions. The VPS only pulls an image and starts the `traderoute` compose project. Nothing else on the server is touched.

## One-time setup (run through Claude Code, not chat)

1. **Read-only checks first**
   - `df -h /` — stop if above 85%
   - `ss -tulpn`, `docker ps`, `pm2 list`, `ls /etc/nginx/sites-enabled`
   - `grep -rn "<candidate port>" /opt/*/docker-compose*.yml /etc/nginx/sites-enabled/`
   - Pick a port nobody uses. Write it into `docs/PORTS.md` and commit.
2. **Folder and env**
   - `mkdir -p /opt/traderoute`
   - Create `/opt/traderoute/.env` from `.env.example`: set `APP_PORT`, `POSTGRES_PASSWORD`, `AUTH_SECRET`, `SITE_URL=https://<domain>`, `IMAGE=ghcr.io/<owner>/traderoute`, sign-in settings, `ADMIN_EMAIL`. Keep both feature flags `false`.
   - Create `/opt/traderoute/other-sites.txt`: one live domain per line (all other sites on the VPS). The deploy script records their status codes before and checks them after.
3. **Nginx (new file only)**
   - Copy `deploy/nginx-traderoute.conf` to `/etc/nginx/sites-available/traderoute`, replace `DOMAIN` and `APP_PORT`.
   - `ln -s /etc/nginx/sites-available/traderoute /etc/nginx/sites-enabled/traderoute`
   - `nginx -t` must pass **before** `systemctl reload nginx`.
   - `certbot --nginx -d DOMAIN -d www.DOMAIN` (this domain only).
4. **GitHub**
   - Secrets: `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_PORT` (image pull uses the job's own GITHUB_TOKEN; no PAT).
   - Environment: `production`.
   - Variable: `DEPLOY_ENABLED=true` (deploys are skipped until this exists).
5. **First seed** (after the first successful deploy):
   `docker exec traderoute-app node dist/seed.js` — creates the mentor placeholder, default announcements and the admin user from `ADMIN_EMAIL`.

## No domain yet?
Skip step 3 (nginx/certbot). Set `SITE_URL=http://127.0.0.1:APP_PORT` and check the site through an SSH tunnel: `ssh -N -L APP_PORT:127.0.0.1:APP_PORT user@host`, then open http://127.0.0.1:APP_PORT/en. Add nginx + certbot and change SITE_URL when the domain is ready.

## Cron (host crontab on the VPS, this project only)

```
* * * * *    curl -fsS -m 50 -H "X-Cron-Key: $CRON_KEY" http://127.0.0.1:APP_PORT/api/cron/prices    >/dev/null
*/5 * * * *  curl -fsS -m 50 -H "X-Cron-Key: $CRON_KEY" http://127.0.0.1:APP_PORT/api/cron/reminders >/dev/null
0 */12 * * * curl -fsS -m 120 -H "X-Cron-Key: $CRON_KEY" http://127.0.0.1:APP_PORT/api/cron/rank    >/dev/null
```

Add with `crontab -e` as the deploy user; replace `$CRON_KEY` and `APP_PORT` with the values from `/opt/traderoute/.env`.

## Every deploy

`git push origin main` → lint, typecheck, test, build → image `ghcr.io/<owner>/traderoute:<sha>` → `scripts/deploy.sh <sha>` on the VPS:

1. Aborts if disk > 85% or `APP_PORT` is taken by something else
2. Snapshots status codes of every domain in `other-sites.txt`
3. `docker compose -p traderoute pull app && up -d`
4. Polls `/api/health` for 90 s; on failure prints logs and rolls back to the previous tag
5. Re-checks every other domain and fails loudly if any status changed

After a deploy, open `https://DOMAIN/en` and `/ml` in a browser and check the real page (layout, fonts, language switch, mobile). An HTTP 200 alone is not proof.

## Never

`pm2 kill`, `docker system prune`, `rm -rf`, any `rm` on the VPS, writing files outside `/opt/traderoute` (no `/tmp`), `git reset --hard`, editing another site's nginx file or compose project.
