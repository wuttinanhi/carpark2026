# Car Parking Reservation (2026 Rewrite)

Full-stack car parking reservation platform rewritten from `./legacy` into a pnpm monorepo with a Django REST + Channels API, Material UI admin dashboard, React Native Paper Android app, shared TypeScript client library, MySQL, Adminer, and Stripe integration.

## Repository Structure

- `api/` — Django 5 + DRF + SimpleJWT + Django Channels (Daphne ASGI) + PyMySQL backend, managed with `uv`
- `packages/shared/` — `@carpark/shared` TypeScript enums, DTOs, `ApiClient`, domain services, native `WebSocket` chat client, and formatters
- `admin-web/` — React + TypeScript + Vite + Material UI (MUI) admin dashboard
- `mobile-app/` — React Native + Expo Router + React Native Paper + `@stripe/stripe-react-native` Android app
- `deployments/nginx/` — Production Nginx reverse proxy configuration (HTTP + WebSocket `/ws/`)
- `scripts/` — Operational helper scripts (`compose-up.sh`, `compose-down.sh`, `compose-stripe-up.sh`, `test-all.sh`, `build-images.sh`, `build-android-apk.sh`, `install-openjdk-17.sh`)
- `legacy/` — Original reference codebase (read-only)

## Prerequisites

- **Docker & Docker Compose v2**
- **Python 3.12+** and **uv**
- **Node.js 20+** and **pnpm 10+**
- **Android SDK + OpenJDK 17** (only required when manually building the Android `.apk`)

## Quickstart (Development Stack)

1. Copy `.env.example` to `.env` and fill in your Stripe keys and credentials:

   ```bash
   cp .env.example .env
   ```

2. Start MySQL, Adminer, Django API, invoice-sync worker, and Admin Web:

   ```bash
   ./scripts/compose-up.sh
   ```

   Service URLs:
   - API + WebSocket server: `http://localhost:8080/api/v1/health/`
   - Admin Web Dashboard: `http://localhost:8082`
   - Adminer (MySQL UI, server `mysql`): `http://localhost:8081`

3. Optionally seed demo data into the running API container:

   ```bash
   docker compose exec api uv run --no-sync python manage.py seed_mock_data
   ```

4. Stop the stack:

   ```bash
   ./scripts/compose-down.sh
   ```

## Stripe Webhook Forwarding

`docker-compose.stripe.yml` runs the Stripe CLI container and forwards events to `http://host.docker.internal:8080/api/v1/payments/stripe/webhook/`:

```bash
./scripts/compose-stripe-up.sh
```

Ensure `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, and `STRIPE_WEBHOOK_SECRET` in `.env` match your Stripe test account / CLI webhook signing secret.

## Production Compose

Validate or start the production stack (Nginx reverse proxy on port `80` routing `/api/` and `/ws/` to Django ASGI and `/` to Admin Web):

```bash
docker compose -f docker-compose.prod.yml config
./scripts/build-images.sh prod
docker compose -f docker-compose.prod.yml up -d
```

## Automated Checks

Run all Python and JS/TS checks (Gradle/APK builds are intentionally excluded):

```bash
./scripts/test-all.sh
```

## Manual Android APK Build (Without EAS Login)

Because Gradle builds are resource-intensive, build the APK manually when ready:

1. Ensure OpenJDK 17 and Android SDK (`ANDROID_HOME`) are available:

   ```bash
   ./scripts/install-openjdk-17.sh --keep-default
   ```

2. Build a release (default) or debug APK:

   ```bash
   ./scripts/build-android-apk.sh --release
   # or
   ./scripts/build-android-apk.sh --debug
   ```

The output `.apk` is copied to `mobile-app/dist/`.
