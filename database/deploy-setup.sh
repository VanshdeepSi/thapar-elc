#!/usr/bin/env bash
# Applies database/schema.sql to the database named by DATABASE_URL (for example Neon).
# The schema is idempotent. The development seed is never applied here.
set -euo pipefail

if [ -z "${DATABASE_URL:-}" ]; then
  echo "Set DATABASE_URL to the target Postgres connection string first." >&2
  exit 1
fi

cd "$(dirname "$0")/.."
node database/setup.mjs
