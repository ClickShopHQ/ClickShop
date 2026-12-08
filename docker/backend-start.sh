#!/bin/sh
# Backend container: migrate (the first run also creates the demo catalogue), seed the admin user + publishable
# key, hand the key to the storefront through the shared volume, then serve.
set -e
cd /app/apps/backend/.medusa/server
node node_modules/@medusajs/cli/cli.js db:migrate
SEED_OUTPUT_FILE=/shared/seed.json node node_modules/@medusajs/cli/cli.js exec ./src/scripts/clickshop-seed.js
exec node node_modules/@medusajs/cli/cli.js start
