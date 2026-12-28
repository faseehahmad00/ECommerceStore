#!/usr/bin/env bash
# Development: yarn admin:create you@example.com a-long-password
# With Docker: docker compose exec backend yarn medusa user -e EMAIL -p PASSWORD
set -euo pipefail
[ $# -eq 2 ] || { echo "Usage: yarn admin:create EMAIL PASSWORD" >&2; exit 1; }
cd "$(dirname "$0")/../apps/backend"
exec yarn -s medusa user -e "$1" -p "$2"
