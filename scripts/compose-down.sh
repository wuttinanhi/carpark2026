#!/usr/bin/env bash
# Stop the Car Parking Reservation Docker Compose stack.
# Usage: ./scripts/compose-down.sh [docker compose down flags...]

set -euo pipefail

docker compose down "$@"
