#!/bin/sh
set -eu

TARGET_HOST="${TUNNEL_TARGET_HOST:-host.docker.internal}"
TARGET_PORT="${TUNNEL_TARGET_PORT:-8080}"
SUBDOMAIN="${TUNNEL_SUBDOMAIN:-carpark2026}"

echo "Starting localtunnel: https://${SUBDOMAIN}.loca.lt -> http://${TARGET_HOST}:${TARGET_PORT}"
exec lt --port "${TARGET_PORT}" --local-host "${TARGET_HOST}" --subdomain "${SUBDOMAIN}"
