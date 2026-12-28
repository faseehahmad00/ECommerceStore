#!/usr/bin/env bash
# Sets up the store: asks a few questions, writes .env, starts everything with
# Docker and creates your admin account.
#
#   ./setup.sh          run the store with Docker
#   ./setup.sh --dev    only prepare .env, the database and Redis for "yarn dev"
#
# A question is skipped when its variable is already set, for example:
#   STORE_NAME="My Shop" STORE_COUNTRY=de STORE_CURRENCY=eur ./setup.sh
set -euo pipefail
cd "$(dirname "$0")"

DEV=false
[ "${1:-}" = "--dev" ] && DEV=true

fail() { echo "Error: $*" >&2; exit 1; }
command -v docker >/dev/null || fail "Docker is not installed. Get it from https://docs.docker.com/get-docker/"
docker compose version >/dev/null 2>&1 || fail "Docker Compose v2 is missing. Update Docker."
docker info >/dev/null 2>&1 || fail "Docker is not running. Start it and try again."

# ask VARIABLE "Question" "default"
ask() {
  local name="$1" answer=""
  [ -n "${!name:-}" ] && return
  if [ -t 0 ]; then
    read -r -p "$2${3:+ [$3]}: " answer
  fi
  printf -v "$name" '%s' "${answer:-$3}"
}
lower() { printf '%s' "$1" | tr '[:upper:]' '[:lower:]'; }
secret() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }
# An apostrophe would end the quoted value in .env, so use the typographic one.
quote() { printf "'%s'" "$(printf '%s' "$1" | tr -d '\r\n' | sed "s/'/’/g")"; }
setting() { sed -n "s/^$1=//p" .env | tail -1 | sed "s/^'\(.*\)'\$/\1/"; }

if [ -f .env ]; then
  echo "Using the settings in .env (delete that file to answer the questions again)."
else
  ask STORE_NAME "Store name" "My Store"
  ask STORE_COUNTRY "Country you sell in, two letters (us, gb, de, in, ...)" "us"
  ask STORE_CURRENCY "Currency, three letters (usd, gbp, eur, inr, ...)" "usd"
  ask STORE_EMAIL "Your email address" ""
  STORE_COUNTRY="$(lower "$STORE_COUNTRY")"
  STORE_CURRENCY="$(lower "$STORE_CURRENCY")"
  [[ "$STORE_COUNTRY" =~ ^[a-z]{2}$ ]] || fail "The country must be two letters, such as us."
  [[ "$STORE_CURRENCY" =~ ^[a-z]{3}$ ]] || fail "The currency must be three letters, such as usd."

  if $DEV; then
    STOREFRONT_URL="${STOREFRONT_URL:-http://localhost:8000}"
  else
    echo
    echo "Web address of the shop, such as https://shop.example.com."
    ask STOREFRONT_URL "Leave it as it is to try the store on this computer" "http://localhost:${STOREFRONT_PORT:-8000}"
  fi
  STOREFRONT_URL="${STOREFRONT_URL%/}"
  [[ "$STOREFRONT_URL" =~ ^https?://[^/[:space:]]+$ ]] || fail "The web address must look like https://shop.example.com."

  COMPOSE_PROFILES="${COMPOSE_PROFILES:-}"
  TUNNEL_TOKEN="${TUNNEL_TOKEN:-}"
  if [[ "$STOREFRONT_URL" == https://* ]]; then
    ask BACKEND_URL "Web address of the admin" "https://admin.${STOREFRONT_URL#https://}"
    if [ -z "$COMPOSE_PROFILES" ] && [ -t 0 ]; then
      echo
      echo "How do visitors reach this machine?"
      echo "  1  It is a public server and both addresses point to it (HTTPS is automatic)"
      echo "  2  Through a Cloudflare Tunnel"
      echo "  3  Through a web server that I set up myself"
      ask REACH "Choose 1, 2 or 3" "1"
      case "$REACH" in
        1) COMPOSE_PROFILES=https ;;
        2) COMPOSE_PROFILES=tunnel; ask TUNNEL_TOKEN "Tunnel token" "" ;;
        3) ;;
        *) fail "Choose 1, 2 or 3." ;;
      esac
    fi
  fi
  BACKEND_URL="${BACKEND_URL:-http://localhost:${BACKEND_PORT:-9000}}"
  BACKEND_URL="${BACKEND_URL%/}"

  TIMEZONE="${STORE_TIMEZONE:-$(readlink /etc/localtime 2>/dev/null | sed -n 's|.*zoneinfo/||p')}"

  umask 077
  while IFS= read -r line || [ -n "$line" ]; do
    name="${line%%=*}"
    case "$name" in
      STORE_NAME | STORE_EMAIL) line="$name=$(quote "${!name}")" ;;
      STORE_TIMEZONE) line="$name=${TIMEZONE:-UTC}" ;;
      STORE_COUNTRY | STORE_CURRENCY | STOREFRONT_URL | BACKEND_URL | COMPOSE_PROFILES | TUNNEL_TOKEN) line="$name=${!name}" ;;
      JWT_SECRET | COOKIE_SECRET | ORDER_CONFIRM_SECRET | REVALIDATE_SECRET | POSTGRES_PASSWORD) line="$name=$(secret)" ;;
      COMPOSE_PROJECT_NAME | STORE_SAMPLE_PRODUCTS | STOREFRONT_PORT | BACKEND_PORT | POSTGRES_PORT | REDIS_PORT)
        [ -n "${!name:-}" ] && line="$name=${!name}" ;;
    esac
    printf '%s\n' "$line"
  done <.env.template >.env.partial
  mv .env.partial .env
  echo "Settings and new secrets saved in .env. Keep that file private."
fi

if $DEV; then
  docker compose up -d --wait postgres redis
  cat <<'TEXT'

The database is ready. Next:
  yarn install
  yarn db:setup
  yarn admin:create you@example.com a-long-password
  yarn dev
TEXT
  exit 0
fi

echo
echo "Building and starting the store. The first time takes several minutes."
docker compose up -d --build --wait || {
  docker compose logs --tail 40 backend storefront
  fail "The store did not start. The last log lines are above."
}

echo
ask ADMIN_EMAIL "Email address for your admin account (empty to skip)" "$(setting STORE_EMAIL)"
if [ -n "$ADMIN_EMAIL" ]; then
  GENERATED=false
  if [ -z "${ADMIN_PASSWORD:-}" ] && [ -t 0 ]; then
    read -r -s -p "Password, at least 8 characters (empty to make one): " ADMIN_PASSWORD
    echo
  fi
  if [ -z "${ADMIN_PASSWORD:-}" ]; then
    ADMIN_PASSWORD="$(secret | cut -c1-20)"
    GENERATED=true
  fi
  [ "${#ADMIN_PASSWORD}" -ge 8 ] || fail "The password is too short. Run ./setup.sh again."
  if docker compose exec -T backend yarn -s medusa user -e "$ADMIN_EMAIL" -p "$ADMIN_PASSWORD" >/dev/null 2>&1; then
    echo "Admin account: $ADMIN_EMAIL"
    if $GENERATED; then echo "Password: $ADMIN_PASSWORD"; fi
  else
    echo "No account was created. $ADMIN_EMAIL probably has one already."
  fi
fi

cat <<TEXT

Your store is ready.
  Shop:  $(setting STOREFRONT_URL)
  Admin: $(setting BACKEND_URL)/app

Sign in to the admin and open "Store Front Assets" to add your logo, images,
contact details and texts.
TEXT
