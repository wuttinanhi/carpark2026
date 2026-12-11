#!/usr/bin/env bash
# Reset all database tables and re-seed baseline admin and pricing defaults.
# Runs inside the running Docker Compose `api` container by default, or locally with `--local`.
# Usage: ./scripts/reset-db.sh [--yes] [--mock] [--local]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"

ASSUME_YES=false
RUN_MOCK=false
USE_LOCAL=false

for arg in "$@"; do
  case "${arg}" in
    -y|--yes)
      ASSUME_YES=true
      ;;
    --mock)
      RUN_MOCK=true
      ;;
    --local)
      USE_LOCAL=true
      ;;
    -h|--help)
      echo "Usage: ./scripts/reset-db.sh [--yes] [--mock] [--local]"
      echo "  -y, --yes  Skip interactive confirmation prompt"
      echo "  --mock     Also run seed_mock_data after resetting"
      echo "  --local    Run manage.py locally via uv in ./api instead of Docker"
      exit 0
      ;;
    *)
      echo "Unknown argument: ${arg}" >&2
      echo "Usage: ./scripts/reset-db.sh [--yes] [--mock] [--local]" >&2
      exit 1
      ;;
  esac
done

if [[ "${ASSUME_YES}" == false ]]; then
  read -r -p "This will erase ALL database records. Continue? [y/N] " confirm
  if [[ ! "${confirm}" =~ ^[Yy]$ ]]; then
    echo "Aborted."
    exit 0
  fi
fi

cd "${PROJECT_ROOT}"

run_manage() {
  if [[ "${USE_LOCAL}" == false ]] && docker compose ps --status running --services 2>/dev/null | grep -qx "api"; then
    docker compose exec -T api uv run python manage.py "$@"
  else
    (cd api && uv run python manage.py "$@")
  fi
}

echo "==> Flushing database tables..."
run_manage flush --no-input

echo "==> Re-seeding admin account and default pricing..."
run_manage seed_admin
run_manage seed_defaults

if [[ "${RUN_MOCK}" == true ]]; then
  echo "==> Seeding mock data..."
  run_manage seed_mock_data
fi

echo "==> Database reset complete."
