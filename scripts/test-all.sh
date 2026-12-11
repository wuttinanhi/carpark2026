#!/usr/bin/env bash
# Run lint, typecheck, unit tests, and web build checks across the repository.
# Intentionally skips Gradle and Android APK builds (run ./scripts/build-android-apk.sh manually).

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "==> Checking shell script syntax"
bash -n scripts/*.sh api/scripts/*.sh admin-web/scripts/*.sh

echo "==> Running Django API checks (ruff + migrations check + pytest)"
(
  cd api
  uv sync --frozen
  uv run python manage.py makemigrations --check --settings=config.settings_test
  uv run ruff check .
  uv run pytest -v
)

echo "==> Installing JS/TS workspace dependencies"
pnpm install --frozen-lockfile

echo "==> Building and testing @carpark/shared"
pnpm --filter @carpark/shared build
pnpm --filter @carpark/shared typecheck
pnpm --filter @carpark/shared lint
pnpm --filter @carpark/shared test

echo "==> Verifying admin-web (typecheck + lint + build)"
pnpm --filter admin-web typecheck
pnpm --filter admin-web lint
pnpm --filter admin-web build

echo "==> Verifying mobile-app (typecheck + lint only; Gradle skipped)"
pnpm --filter mobile-app typecheck
pnpm --filter mobile-app lint

echo "==> All automated checks passed."
