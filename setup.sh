#!/bin/sh
# Make .env for the docker kit, with fresh random secrets, so you never have to invent one.
#
#   ./setup.sh                                  # a shop on http://localhost:8080
#   ./setup.sh https://shop.example.com         # the address shoppers will use (set it BEFORE the first start)
#   ./setup.sh https://shop.example.com you@example.com
#
# Then: docker compose up -d --build
set -eu
cd "$(dirname "$0")"

if [ -f .env ]; then
  echo "setup: .env already exists. It holds your database password, so it is never overwritten." >&2
  echo "setup: to change the address, edit STORE_URL in .env, then: docker compose up -d" >&2
  exit 1
fi

URL="${1:-http://localhost:8080}"
URL="${URL%/}"
EMAIL="${2:-admin@example.com}"
if ! printf '%s' "$URL" | grep -Eq '^https?://[A-Za-z0-9.-]+(:[0-9]+)?$'; then
  echo "setup: use just the address, like https://shop.example.com or http://localhost:8080 (got: $URL)" >&2
  exit 2
fi
if ! printf '%s' "$EMAIL" | grep -Eq '^[^[:space:]|@]+@[^[:space:]|@]+$'; then
  echo "setup: that admin email does not look right: $EMAIL" >&2
  exit 2
fi

# The port docker publishes: the one in a local address (http://localhost:9090 → 9090), else 8080.
PORT=8080
case "$URL" in
  http://localhost:*|http://127.0.0.1:*) PORT="${URL##*:}" ;;
esac

# Random hex from the kernel; needs no openssl.
rnd() { od -An -N"$1" -tx1 /dev/urandom | tr -d ' \n'; }
ADMIN_PASSWORD="$(rnd 12)"

umask 077
sed -e "s|^STORE_URL=.*|STORE_URL=$URL|" \
    -e "s|^PORT=.*|PORT=$PORT|" \
    -e "s|^ADMIN_EMAIL=.*|ADMIN_EMAIL=$EMAIL|" \
    -e "s|^ADMIN_PASSWORD=.*|ADMIN_PASSWORD=$ADMIN_PASSWORD|" \
    -e "s|^JWT_SECRET=.*|JWT_SECRET=$(rnd 32)|" \
    -e "s|^COOKIE_SECRET=.*|COOKIE_SECRET=$(rnd 32)|" \
    -e "s|^POSTGRES_PASSWORD=.*|POSTGRES_PASSWORD=$(rnd 24)|" \
    .env.example > .env

echo "setup: wrote .env"
echo "  shop:   $URL"
echo "  admin:  $URL/app"
echo "  login:  $EMAIL / $ADMIN_PASSWORD   (also in .env; change it in the admin after the first login)"
echo
echo "next:   docker compose up -d --build"
