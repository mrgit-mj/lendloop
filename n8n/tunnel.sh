#!/usr/bin/env bash
# Starts the tunnel and tells Convex its address and the signing secret.
# Run it again whenever the tunnel restarts, because the address changes.
# Create the n8n owner account first: the tunnel makes the login page public.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! curl -sf http://localhost:5678/rest/settings | grep -q '"showSetupOnFirstLoad":false'; then
  echo "Create the owner account at http://localhost:5678 first." >&2
  exit 1
fi

docker compose --profile tunnel up -d
url=""
for _ in $(seq 1 30); do
  # The last address in the log is the current one.
  url=$(docker compose --profile tunnel logs --no-log-prefix tunnel 2>&1 |
    grep -oE 'https://[a-z0-9.-]+\.trycloudflare\.com' | tail -1 || true)
  [ -n "$url" ] && break
  sleep 1
done
if [ -z "$url" ]; then
  echo "The tunnel has no address yet. See: docker compose --profile tunnel logs tunnel" >&2
  exit 1
fi

# shellcheck disable=SC1091
source n8n/.env
npx convex env set N8N_WEBHOOK_URL "$url/webhook/lendloop-notification"
printf '%s' "$N8N_WEBHOOK_SECRET" | npx convex env set N8N_WEBHOOK_SECRET
echo "Convex now calls n8n at $url. A new address can take a minute to work."
echo "If it stays unreachable, get another: docker compose --profile tunnel up -d --force-recreate tunnel"
