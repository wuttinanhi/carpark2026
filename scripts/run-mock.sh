#!/usr/bin/env bash
# Seed small idempotent mock data (users, parking lots, cars, reservations, payments, and chats).
# Runs inside the running Docker Compose `api` container by default, or locally with `--local`.
# Usage: ./scripts/run-mock.sh [--local]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

USE_LOCAL=false

for arg in "$@"; do
  case "${arg}" in
    --local)
      USE_LOCAL=true
      ;;
    -h|--help)
      echo "Usage: ./scripts/run-mock.sh [--local]"
      echo "  (default)  Run seed_mock_data inside the running Docker Compose api container"
      echo "  --local    Run seed_mock_data locally via uv in ./api"
      exit 0
      ;;
    *)
      echo "Unknown argument: ${arg}" >&2
      echo "Usage: ./scripts/run-mock.sh [--local]" >&2
      exit 1
      ;;
  esac
done

cd "${PROJECT_ROOT}"

MOCK_SEED_ARGS=(
  --charge-within-hour 50
  --charge-more-than-a-hour 100
  --charge-more-than-a-day 200
)

if [[ "${USE_LOCAL}" == false ]] && docker compose ps --status running --services 2>/dev/null | grep -qx "api"; then
  echo "==> Seeding mock data inside Docker container (api)..."
  docker compose exec -T api uv run python manage.py seed_mock_data "${MOCK_SEED_ARGS[@]}"
else
  echo "==> Seeding mock data locally via uv in ./api..."
  (cd api && uv run python manage.py seed_mock_data "${MOCK_SEED_ARGS[@]}")
fi

cat <<'EOF'

Mock pricing settings applied:
  Within first hour: 50 THB
  Hourly rate:       100 THB
  Daily rate:        200 THB

Mock accounts:
  Admin:   admin@example.com   (password from .env ADMIN_PASSWORD, or admin-password if newly created)
  Drivers: adam@example.com    / adam-password
           bobbie@example.com  / bobbie-password
           charlie@example.com / charlie-password
EOF
