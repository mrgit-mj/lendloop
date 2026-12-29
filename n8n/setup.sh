#!/usr/bin/env bash
# Loads the credentials and workflows into the running n8n container.
# Safe to run again: everything has a fixed ID, so it is updated, not copied.
set -euo pipefail
cd "$(dirname "$0")/.."

env_file=n8n/.env
(umask 077 && touch "$env_file")
# One secret for each direction: Convex to n8n, and n8n to Convex.
for name in N8N_WEBHOOK_SECRET N8N_CALLBACK_SECRET; do
  if ! grep -q "^$name=" "$env_file"; then
    echo "$name=$(openssl rand -hex 32)" >> "$env_file"
    echo "Added a new $name to $env_file."
  fi
done
# shellcheck disable=SC1090
source "$env_file"

# The workflow files have a placeholder instead of your Convex address.
site_url=$(sed -nE 's/^NEXT_PUBLIC_CONVEX_SITE_URL="?([^"]+)"?$/\1/p' .env.local)
if [ -z "$site_url" ]; then
  echo "NEXT_PUBLIC_CONVEX_SITE_URL is missing in .env.local. Run npx convex dev first." >&2
  exit 1
fi

# n8n encrypts these on import. They go through stdin and are deleted after, so
# the secret is never in a command line or in the workflow files.
docker compose exec -T n8n sh -c '
  umask 077
  trap "rm -f /tmp/credentials.json" EXIT
  cat > /tmp/credentials.json
  n8n import:credentials --input=/tmp/credentials.json' <<JSON
[
  {
    "id": "lendloopHmac0001",
    "name": "LendLoop webhook secret",
    "type": "crypto",
    "data": { "hmacSecret": "$N8N_WEBHOOK_SECRET" }
  },
  {
    "id": "lendloopHmac0002",
    "name": "LendLoop callback secret",
    "type": "crypto",
    "data": { "hmacSecret": "$N8N_CALLBACK_SECRET" }
  },
  {
    "id": "lendloopSmtp0001",
    "name": "Mailpit",
    "type": "smtp",
    "data": { "host": "mailpit", "port": 1025, "secure": false, "disableStartTls": true, "user": "", "password": "" }
  }
]
JSON

docker compose exec -T n8n sh -c '
  rm -rf /tmp/workflows && mkdir /tmp/workflows
  for file in /workflows/*.json; do
    sed "s|https://your-deployment.convex.site|$1|g" "$file" > "/tmp/workflows/$(basename "$file")"
  done
  n8n import:workflow --separate --input=/tmp/workflows' sh "$site_url"
for id in lendloopErrors01 lendloopRequest1 lendloopOverdue1; do
  docker compose exec -T n8n n8n publish:workflow --id="$id"
done

for name in N8N_WEBHOOK_SECRET N8N_CALLBACK_SECRET; do
  printf '%s' "${!name}" | npx convex env set "$name"
done
