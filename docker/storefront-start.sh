#!/bin/sh
# Storefront container: wait for the backend's seed to publish the storefront key, then serve.
set -e
i=0
while [ ! -s /shared/seed.json ]; do
  i=$((i + 1))
  [ "$i" -gt 300 ] && { echo "storefront: no /shared/seed.json from the backend after 10 minutes" >&2; exit 1; }
  sleep 2
done
MEDUSA_PUBLISHABLE_KEY="$(node -e 'process.stdout.write(require("/shared/seed.json").publishable_key)')"
export MEDUSA_PUBLISHABLE_KEY
exec node apps/storefront/server.js
