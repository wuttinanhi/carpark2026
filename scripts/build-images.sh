#!/usr/bin/env bash
# Build Docker images for the Car Parking Reservation stack.
# Usage: ./scripts/build-images.sh [dev|prod]

set -euo pipefail

TARGET="${1:-dev}"

case "$TARGET" in
  dev)
    docker compose build
    ;;
  prod)
    docker compose -f docker-compose.prod.yml build
    ;;
  -h|--help)
    echo "Usage: $0 [dev|prod]"
    exit 0
    ;;
  *)
    echo "Unknown target: $TARGET (expected 'dev' or 'prod')" >&2
    exit 1
    ;;
esac
