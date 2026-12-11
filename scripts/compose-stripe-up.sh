#!/usr/bin/env bash
# Start the Stripe CLI webhook forwarder container using docker-compose.stripe.yml.
# Usage: ./scripts/compose-stripe-up.sh

set -euo pipefail

docker compose -f docker-compose.stripe.yml up --build "$@"
