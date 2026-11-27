#!/usr/bin/env bash
# Starts the local Postgres container (docker or podman) and waits until it accepts connections.
set -euo pipefail

NAME=elc-postgres
PORT=54329
IMAGE=docker.io/library/postgres:17-alpine

if command -v docker >/dev/null 2>&1; then
  ENGINE=docker
elif command -v podman >/dev/null 2>&1; then
  ENGINE=podman
else
  echo "Install docker or podman, or set DATABASE_URL to an existing Postgres database." >&2
  exit 1
fi

if [ -n "$($ENGINE ps -q --filter "name=^${NAME}$")" ]; then
  echo "--> ${NAME} is already running."
elif [ -n "$($ENGINE ps -aq --filter "name=^${NAME}$")" ]; then
  echo "--> Starting existing ${NAME} container..."
  $ENGINE start "$NAME" >/dev/null
else
  echo "--> Creating ${NAME} (${IMAGE}) on 127.0.0.1:${PORT}..."
  $ENGINE run -d --name "$NAME" \
    -e POSTGRES_USER=elc -e POSTGRES_PASSWORD=elc -e POSTGRES_DB=elc \
    -p "127.0.0.1:${PORT}:5432" "$IMAGE" >/dev/null
fi

for _ in $(seq 1 30); do
  if $ENGINE exec "$NAME" pg_isready -U elc -d elc >/dev/null 2>&1; then
    echo "--> Postgres is ready at postgres://elc:elc@127.0.0.1:${PORT}/elc"
    exit 0
  fi
  sleep 1
done

echo "Postgres did not become ready in 30 seconds." >&2
exit 1
