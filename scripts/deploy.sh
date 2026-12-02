#!/usr/bin/env bash
# Trade Route deploy on srv988590. Called by GitHub Actions as: bash /opt/traderoute/deploy.sh <tag>
# Touches ONLY the traderoute compose project. Never runs pm2 kill, docker system prune, rm -rf or git reset.
set -euo pipefail

TAG="${1:?usage: deploy.sh <image-tag>}"
DIR=/opt/traderoute
cd "$DIR"

# ---------- 1. Read-only blast-radius checks ----------
USE=$(df --output=pcent / | tail -1 | tr -dc '0-9')
echo "disk used: ${USE}%"
if [ "$USE" -gt 85 ]; then echo "ABORT: root disk above 85%"; exit 1; fi
free -m | head -2

APP_PORT=$(grep -E '^APP_PORT=' .env | cut -d= -f2 | tr -d ' ')
[ -n "$APP_PORT" ] || { echo "ABORT: APP_PORT missing in .env"; exit 1; }
if ss -ltn "sport = :$APP_PORT" | grep -q LISTEN && ! docker ps --format '{{.Names}} {{.Ports}}' | grep -q "traderoute-app.*127.0.0.1:$APP_PORT->"; then
  echo "ABORT: port $APP_PORT is used by something other than traderoute-app"; exit 1
fi

# Snapshot status codes of every other site (list in other-sites.txt). Files stay inside /opt/traderoute — never /tmp; overwritten each deploy, never deleted.
: > "$DIR/sites-before-deploy.txt"
if [ -f other-sites.txt ]; then
  while read -r d; do [ -z "$d" ] && continue; printf '%s %s\n' "$d" "$(curl -s -o /dev/null -m 10 -w '%{http_code}' "https://$d" || true)" >> "$DIR/sites-before-deploy.txt"; done < other-sites.txt
fi

# ---------- 2. Pull and start (this project only) ----------
PREV=$(cat .deployed_tag 2>/dev/null || echo "")
sed -i "s/^TAG=.*/TAG=$TAG/" .env
docker compose -p traderoute pull app
docker compose -p traderoute up -d

# ---------- 3. Health check with rollback ----------
ok=0
for i in $(seq 1 30); do
  if curl -fsS -m 5 "http://127.0.0.1:$APP_PORT/api/health" | grep -q '"ok"'; then ok=1; break; fi
  sleep 3
done
if [ "$ok" -ne 1 ]; then
  echo "health check FAILED"
  docker compose -p traderoute logs --tail=80 app || true
  if [ -n "$PREV" ]; then
    echo "rolling back to $PREV"
    sed -i "s/^TAG=.*/TAG=$PREV/" .env
    docker compose -p traderoute up -d app
  fi
  exit 1
fi
echo "$TAG" > .deployed_tag
echo "healthy on $TAG"

# ---------- 4. Verify other sites are unchanged ----------
fail=0
while read -r d before; do
  after=$(curl -s -o /dev/null -m 10 -w '%{http_code}' "https://$d" || true) # curl exits non-zero on TLS/DNS errors; don't abort under set -e
  if [ "$before" != "$after" ]; then echo "CHANGED: $d $before -> $after"; fail=1; else echo "same: $d $after"; fi
done < "$DIR/sites-before-deploy.txt"
[ "$fail" -eq 0 ] || { echo "WARNING: another site changed status during deploy — investigate before next deploy"; exit 1; }
