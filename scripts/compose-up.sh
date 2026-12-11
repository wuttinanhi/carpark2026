#!/usr/bin/env bash
# Start the Car Parking Reservation Docker Compose stack.
# Usage: ./scripts/compose-up.sh [service ...]

set -euo pipefail

docker compose up -d --build "$@"
