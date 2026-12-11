#!/usr/bin/env bash
# Periodically reconcile unpaid invoices with Stripe every 30 seconds.

set -euo pipefail

STOP_REQUESTED=0
SLEEP_PID=""

handle_signal() {
    STOP_REQUESTED=1
    if [ -n "${SLEEP_PID}" ]; then
        kill "${SLEEP_PID}" 2>/dev/null || true
    fi
}

trap handle_signal TERM INT

if [ -n "${MYSQL_HOST:-}" ]; then
    uv run --no-sync python manage.py wait_for_db
fi

while [ "${STOP_REQUESTED}" -eq 0 ]; do
    uv run --no-sync python manage.py sync_unpaid_invoices || true
    if [ "${STOP_REQUESTED}" -ne 0 ]; then
        break
    fi
    sleep 30 &
    SLEEP_PID=$!
    wait "${SLEEP_PID}" || true
    SLEEP_PID=""
done
