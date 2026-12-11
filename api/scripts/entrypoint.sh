#!/usr/bin/env bash
# Container entrypoint: wait for MySQL if configured, run migrations and seed admin, then start Daphne ASGI.

set -euo pipefail

if [ -n "${MYSQL_HOST:-}" ]; then
    uv run --no-sync python manage.py wait_for_db
fi

uv run --no-sync python manage.py migrate --noinput
uv run --no-sync python manage.py seed_admin
uv run --no-sync python manage.py seed_defaults

exec uv run --no-sync daphne -b 0.0.0.0 -p 8080 config.asgi:application
