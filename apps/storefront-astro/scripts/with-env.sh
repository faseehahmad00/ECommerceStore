#!/usr/bin/env bash
# Runs a command with the settings from the .env file in the main folder, plus
# an optional apps/storefront-astro/.env, which wins. Not used by Docker.
set -euo pipefail
cd "$(dirname "$0")/.."

set -a
for file in ../../.env .env; do
  # shellcheck disable=SC1090
  if [ -f "$file" ]; then . "$file"; fi
done
set +a

export PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-${STOREFRONT_URL:-http://localhost:8000}}"
export MEDUSA_BACKEND_INTERNAL_URL="${MEDUSA_BACKEND_INTERNAL_URL:-${BACKEND_URL:-http://localhost:9000}}"
export PUBLIC_MEDUSA_BACKEND_URL="${PUBLIC_MEDUSA_BACKEND_URL:-/medusa-api}"
exec "$@"
