#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo "Deploying to Remote Cloudflare D1 Database (elc-portal-db)"
echo "=================================================="

# 1. Apply Schema to Production
echo "--> Applying database schema to remote D1..."
npx wrangler d1 execute elc-portal-db --remote --file=database/schema.sql

# 2. Apply Seed Data to Production
echo "--> Seeding initial production data..."
npx wrangler d1 execute elc-portal-db --remote --file=database/seed.sql

echo "--> Verifying remote tables..."
npx wrangler d1 execute elc-portal-db --remote --command="SELECT name FROM sqlite_master WHERE type='table';"

echo "=================================================="
echo "Production Cloudflare D1 database successfully deployed!"
echo "=================================================="
