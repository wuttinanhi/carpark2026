#!/usr/bin/env bash
# Start the localtunnel container using docker-compose.tunnel.yml.
# Usage: ./scripts/compose-tunnel-up.sh

set -euo pipefail

docker compose -f docker-compose.tunnel.yml up --build "$@"
