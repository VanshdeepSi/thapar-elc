#!/usr/bin/env bash
set -euo pipefail

echo "=================================================="
echo "Initializing Local Cloudflare D1 Database (elc-portal-db)"
echo "=================================================="

# 1. Apply Schema
echo "--> Applying database schema (database/schema.sql)..."
npx wrangler d1 execute elc-portal-db --local --file=database/schema.sql

# 2. Apply Seed Data
echo "--> Seeding initial test data (database/seed.sql)..."
npx wrangler d1 execute elc-portal-db --local --file=database/seed.sql

echo "--> Verifying database tables..."
npx wrangler d1 execute elc-portal-db --local --command="SELECT name FROM sqlite_master WHERE type='table';"

echo "=================================================="
echo "Local database ready for development!"
echo "=================================================="
