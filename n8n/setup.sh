#!/usr/bin/env bash
# Loads the credentials and workflows into the running n8n container.
# Safe to run again: everything has a fixed ID, so it is updated, not copied.
set -euo pipefail
cd "$(dirname "$0")/.."

env_file=n8n/.env
if [ ! -f "$env_file" ]; then
  (umask 077 && echo "N8N_WEBHOOK_SECRET=$(openssl rand -hex 32)" > "$env_file")
  echo "Created $env_file with a new secret."
fi
# shellcheck disable=SC1090
source "$env_file"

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
    "id": "lendloopSmtp0001",
    "name": "Mailpit",
    "type": "smtp",
    "data": { "host": "mailpit", "port": 1025, "secure": false, "disableStartTls": true, "user": "", "password": "" }
  }
]
JSON

docker compose exec -T n8n n8n import:workflow --separate --input=/workflows
for id in lendloopErrors01 lendloopRequest1; do
  docker compose exec -T n8n n8n publish:workflow --id="$id"
done
