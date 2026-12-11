# Car Parking Reservation 2026 Rewrite Plan

Reference codebase: `./legacy` (read-only reference; all new directories are created at the project root).

## Architecture Overview

- **Monorepo Layout (pnpm workspace at root)**:
  - `api/` — Django + Django REST Framework (DRF) + SimpleJWT + Django Channels (ASGI) + MySQL, managed with `uv`
  - `packages/shared/` — `@carpark/shared` TypeScript library (enums, types/DTOs, API client & domain services, native WebSocket chat client, formatters), linked via `workspace:*`
  - `admin-web/` — React + TypeScript + Vite (`pnpm create vite`) + Material UI (MUI)
  - `mobile-app/` — React Native + TypeScript + Expo (Expo Router + `@stripe/stripe-react-native` config plugin) + React Native Paper, with local Gradle APK build script (no EAS login)
  - `scripts/` — standalone executable operational scripts (`chmod +x`, no inline multi-line Compose/CI scripts)
  - `docker-compose.yml` — full-stack dev Compose (MySQL 9.4, Adminer replacing phpMyAdmin, Django API on `:8080`, unpaid-invoice sync worker, Admin Web on `:8082`)
  - `docker-compose.stripe.yml` — Stripe CLI webhook forwarder (aligned to `http://host.docker.internal:8080/api/v1/payments/stripe/webhook/`)
  - `docker-compose.prod.yml` — production Compose with Nginx reverse proxy (HTTP + WebSocket `/ws/`)
- **Defaults & Conventions**:
  - Currency: `THB` (minimum Stripe charge `10` THB), Timezone: `Asia/Bangkok`
  - API Base Prefix: `/api/v1/` on port `8080`
  - Tooling: `uv` for Python, `pnpm` for JS/TS, relative paths only, `enum`/`TextChoices` for closed variant sets, one file per model/type/class, tests in dedicated separate files
  - Android Verification Policy: automated verification runs `typecheck` and `lint` only; APK/Gradle builds are run manually by the user via `scripts/build-android-apk.sh`

---

### Phase 1: Monorepo, Docker Infrastructure & Scripts Foundation [STATUS: DONE]
- Goal: Establish root pnpm workspace, MySQL + Adminer Docker Compose setup, aligned Stripe Compose config, and base operational scripts.
- Tasks:
  - [x] Create root `package.json`, `pnpm-workspace.yaml` (`packages/*`, `admin-web`, `mobile-app`), and shared `.editorconfig`/base TS config.
  - [x] Create `.env.example` documenting all required MySQL, Django, JWT, Admin seed, and Stripe variables (never committing secrets).
  - [x] Create `docker-compose.yml` with `mysql` (`mysql:9.4.0`), `mysql_test` (port `3307`), and `adminer` (port `8081`, replacing legacy phpMyAdmin), using `Asia/Bangkok` timezone and healthchecks.
  - [x] Update `docker-compose.stripe.yml` default `FORWARD_TO` to `http://host.docker.internal:8080/api/v1/payments/stripe/webhook/`.
  - [x] Create executable scripts in `scripts/`: `compose-up.sh`, `compose-down.sh`, and `compose-stripe-up.sh`.
- Done when: `pnpm install` succeeds at root, `docker compose up -d mysql adminer` starts healthy, Adminer UI is reachable and connects to `mysql`, and `bash -n scripts/*.sh` passes.

### Phase 2: Django API Core, Custom User Model & JWT Auth [STATUS: DONE]
- Goal: Bootstrap the Django + DRF + SimpleJWT backend in `api/` with MySQL support, custom `User` model, auth/user endpoints, and pytest harness.
- Tasks:
  - [x] Initialize `api/` with `uv` (`pyproject.toml`, `uv.lock`) including `django`, `djangorestframework`, `djangorestframework-simplejwt`, `django-cors-headers`, `mysqlclient`, `stripe`, `channels`, `daphne`, `pytest`, `pytest-django`, and `ruff`.
  - [x] Configure Django settings (`api/config/settings.py`) with `TIME_ZONE = "Asia/Bangkok"`, MySQL config from env, DRF pagination/exception formatting, SimpleJWT auth, and rate throttling.
  - [x] Implement `accounts` app with `UserRole` (`TextChoices`: `USER`, `ADMIN`), custom `User` model (`email` unique login, `username` unique, `firstname`, `lastname`, `phone_number`, `citizen_id`, `role`), and `IsAdminRole` permission.
  - [x] Implement `/api/v1/auth/` endpoints: `register/`, `login/`, `refresh/`, `change-password/`, and `admin/change-password/`.
  - [x] Implement `/api/v1/users/` endpoints: `me/` (GET/PATCH), `<id>/` (shareable user details), and `admin/` (paginated search & admin profile update).
  - [x] Add `seed_admin` management command (`ADMIN_EMAIL`, `ADMIN_PASSWORD`), `api/Dockerfile`, `api/scripts/entrypoint.sh` (runs migrations + seeds + starts ASGI server), and wire `api` service on port `8080` in `docker-compose.yml`.
  - [x] Write pytest tests in `api/accounts/tests/` covering auth flows, role guards, password changes, and admin user search/update.
- Done when: `uv run pytest` passes all account/auth tests, `uv run ruff check .` passes, and `docker compose up -d api` serves `GET /api/v1/health/` on port `8080`.

### Phase 3: Django API — Cars, Parking Lots & Pricing Settings [STATUS: DONE]
- Goal: Implement car management with license-plate lookup, parking lot management with live availability, and singleton pricing settings.
- Tasks:
  - [x] Implement `cars` app (`Car` model with `owner`, unique `license_plate`, `car_type`), user endpoints (`/api/v1/cars/` CRUD + `/api/v1/cars/search/?license_plate=...` returning shareable owner details), and admin endpoints (`/api/v1/admin/cars/` paginated search + CRUD).
  - [x] Implement `parking_lots` app (`ParkingLot` model with `location`, `open_status`), availability service (open and no active reservation), user endpoint (`/api/v1/parking-lots/available/`), and admin endpoints (`/api/v1/admin/parking-lots/` list with active occupancy details, create, update, delete blocked if occupied).
  - [x] Implement `pricing` app (`PricingSetting` singleton model: `charge_within_hour`, `charge_more_than_a_hour`, `charge_more_than_a_day`, defaults `0.0`, `10.0`, `100.0`), `GET /api/v1/settings/pricing/`, `PUT /api/v1/admin/settings/pricing/`, and `seed_defaults` management command.
  - [x] Write pytest suites in `cars/tests/`, `parking_lots/tests/`, and `pricing/tests/`.
- Done when: `uv run pytest` and `uv run ruff check .` pass; deleting an occupied parking lot returns `409 Conflict` and license-plate search returns expected shareable owner data.

### Phase 4: Django API — Reservations & Invoice Generation [STATUS: DONE]
- Goal: Implement reservation creation/ending with strict domain validation and accurate automatic invoice calculation.
- Tasks:
  - [x] Implement `reservations` app (`Reservation` model: `user`, `car` `SET_NULL`, `parking_lot` `SET_NULL`, `start_time`, nullable `end_time`).
  - [x] Enforce reservation creation rules inside an atomic transaction: user owns car, parking lot exists and is open/available, car has no active reservation.
  - [x] Implement `payments` core `Invoice` model (`InvoiceStatus` `TextChoices`: `UNPAID`, `PAID`, `CANCELED`, `REFUNDED`, `invoice_uuid`, `reservation`, `user`, `charge_amount` `DecimalField`, `stripe_payment_intent_id`, `description`, `create_date`).
  - [x] Implement `calculate_charge(reservation, pricing)` fixing the legacy `< 1 hour` bug (`< 1h` -> `charge_within_hour`, `1h..23h` -> `charge_more_than_a_hour * hours`, `>= 24h` -> `charge_more_than_a_day * days`; `charge <= 0` marks invoice `PAID`).
  - [x] Implement `/api/v1/reservations/` (paginated user list, create, `POST <id>/end/`) and `/api/v1/admin/reservations/` (paginated searchable list, `POST <id>/end/`), returning the created `invoice` on end.
  - [x] Write pytest tests covering double-booking prevention, ownership checks, ending reservations, and all billing tiers.
- Done when: `uv run pytest` passes all reservation and billing calculation tests with zero regressions.

### Phase 5: Django API — Stripe Payments, Webhook & Unpaid-Invoice Sync [STATUS: DONE]
- Goal: Complete Stripe PaymentIntent creation, verified webhook handling aligned with `docker-compose.stripe.yml`, admin invoice endpoints, periodic unpaid-invoice reconciliation, and mock data seeder.
- Tasks:
  - [x] Implement `GET /api/v1/payments/stripe/public-key/` returning configured `STRIPE_PUBLISHABLE_KEY`.
  - [x] Implement `POST /api/v1/payments/invoices/<id>/pay/` validating ownership, `UNPAID` status, and `>= 10 THB` minimum; creates Stripe `PaymentIntent` (`currency="thb"`, `payment_method_types=["card"]`, invoice metadata), saves `stripe_payment_intent_id`, and returns `stripe_client_secret`.
  - [x] Implement `POST /api/v1/payments/stripe/webhook/` verifying `Stripe-Signature` with `STRIPE_WEBHOOK_SECRET` and idempotently marking the matching invoice `PAID` on `payment_intent.succeeded`.
  - [x] Implement `/api/v1/payments/invoices/` (paginated user list) and `/api/v1/admin/payments/invoices/` (paginated searchable list + PATCH update for `charge_amount`, `status`, `description`).
  - [x] Implement `sync_unpaid_invoices` Django management command and add an `invoice-sync` Compose service running a standalone loop script (`api/scripts/run-invoice-sync.sh`, 30s interval, skipped when Stripe keys are unset).
  - [x] Add `seed_mock_data` management command mirroring `legacy/car-parking-reservation-api/mock/` for dev/demo data.
  - [x] Write pytest tests with mocked Stripe SDK covering PaymentIntent creation, invalid/valid webhook signatures, duplicate webhook idempotency, and `sync_unpaid_invoices`.
- Done when: `uv run pytest` passes all payment/webhook/sync tests, and `docker compose -f docker-compose.stripe.yml up` forwards test Stripe events to `/api/v1/payments/stripe/webhook/` with `200 OK`.

### Phase 6: Django API — Real-Time Chat (REST + Django Channels WebSockets) [STATUS: DONE]
- Goal: Implement real-time user-to-user and user-to-admin messaging using Django Channels native WebSockets and paginated REST history.
- Tasks:
  - [x] Implement `chat` app models (`ChatMessage`: `from_user`, `to_user`, `message`, `send_date`; `ChatHead`: `user`, `target_user`, `last_update_date` with unique constraint on `(user, target_user)`).
  - [x] Implement REST endpoints: `GET /api/v1/chat/heads/` (paginated with `target_user` and `last_chat`) and `GET /api/v1/chat/messages/?to_user_id=<id>` (paginated conversation history).
  - [x] Configure `api/config/asgi.py` with Django Channels `ProtocolTypeRouter`, JWT WebSocket auth middleware, and `ChatConsumer` at `/ws/chat/`.
  - [x] Implement `ChatConsumer` supporting JSON `chat.send` events, persisting `ChatMessage`, upserting `ChatHead` for both users, and broadcasting `chat.receive` to both `user_<id>` channel groups.
  - [x] Write pytest + `channels.testing.WebsocketCommunicator` async tests verifying auth rejection, message persistence, real-time delivery to both users, and `ChatHead` updates.
- Done when: `uv run pytest` passes all REST and async WebSocket chat tests and Daphne serves both HTTP and `/ws/chat/` on port `8080`.

### Phase 7: Shared TypeScript Library (`packages/shared`) [STATUS: DONE]
- Goal: Create `@carpark/shared` so `admin-web` and `mobile-app` share enums, DTOs, API services, WebSocket client, and formatters without duplication.
- Tasks:
  - [x] Initialize `packages/shared/` (`@carpark/shared`) with strict TypeScript config, Vitest, and ESLint; export clean ESM/CJS/type entrypoints compatible with Vite and Metro.
  - [x] Define enums (`UserRole`, `InvoiceStatus`, `SortDirection`, `ChatSocketEventType`) and domain interfaces/DTOs (one file per domain: `auth`, `user`, `car`, `parking-lot`, `reservation`, `payment`, `pricing`, `chat`, `pagination`, `error`).
  - [x] Implement `ApiClient` (fetch wrapper) with injected `TokenStorage` interface (supports browser `localStorage` and React Native `AsyncStorage`), base URL config, JWT refresh handling, and structured `ApiError`.
  - [x] Implement typed domain service classes (`AuthService`, `UserService`, `CarService`, `ParkingLotService`, `ReservationService`, `PaymentService`, `PricingService`, `ChatService`) targeting `/api/v1/...`.
  - [x] Implement `ChatSocketClient` wrapping native `WebSocket` (connect, reconnect backoff, send message, subscribe to incoming messages/errors) for both web and React Native.
  - [x] Add shared utilities (THB currency formatting, `Asia/Bangkok` date/duration formatting, parking fee preview helper, API error message extractor).
  - [x] Write Vitest unit tests in `packages/shared/tests/` for `ApiClient`, services, `ChatSocketClient`, and utilities.
- Done when: `pnpm --filter @carpark/shared typecheck`, `lint`, `test`, and `build` all pass cleanly.

### Phase 8: Admin Web Dashboard — Shell, Auth & Core Management (React + MUI) [STATUS: DONE]
- Goal: Scaffold `admin-web/` with Vite + React + TypeScript + Material UI, consume `@carpark/shared`, and implement Auth, Layout, Parking Lots, Cars, and Users pages.
- Tasks:
  - [x] Scaffold `admin-web/` using `pnpm create vite` (React + TS template), add `@mui/material`, `@mui/icons-material`, `@emotion/react`, `@emotion/styled`, `react-router`, and `@carpark/shared` (`workspace:*`).
  - [x] Create MUI theme, `ServiceProvider` (wiring `ApiClient` with browser `localStorage` token storage and runtime `VITE_API_URL`), `AdminAuthProvider` (enforcing `UserRole.ADMIN`), `AuthGuard`, and global MUI `Snackbar` notifications.
  - [x] Implement Login page and responsive `DashboardLayout` (`Drawer`, `AppBar`, logout action, route navigation).
  - [x] Build reusable MUI `PaginatedTable` (search, sort, page controls) and `ConfirmDialog` components.
  - [x] Implement Parking Lots page (status cards/grid with occupancy info, create/edit MUI `Dialog`, delete confirmation).
  - [x] Implement Cars page (paginated search table, admin create/edit/delete dialogs) and Users page (paginated search table, edit user profile dialog, admin change-password dialog).
- Done when: `pnpm --filter admin-web typecheck`, `lint`, and `build` pass; admin can sign in and perform CRUD on parking lots, cars, and users against the live API.

### Phase 9: Admin Web Dashboard — Reservations, Invoices, Pricing Settings & Live Chat [STATUS: DONE]
- Goal: Complete remaining Admin Web MUI pages and containerize `admin-web/` in `docker-compose.yml`.
- Tasks:
  - [x] Implement Reservations page (paginated searchable MUI table showing user, car, lot, start/end timestamps, and End Reservation action with invoice feedback).
  - [x] Implement Payments/Invoices page (paginated searchable table, status chips mapped from `InvoiceStatus`, edit invoice dialog for amount/status/description).
  - [x] Implement Pricing Settings page (MUI form to read and update `charge_within_hour`, `charge_more_than_a_hour`, `charge_more_than_a_day`).
  - [x] Implement Chat page (two-pane layout with `ChatHeadList` and `ChatBox` using `ChatSocketClient` from `@carpark/shared` for real-time messaging).
  - [x] Add `admin-web/Dockerfile` (multi-stage pnpm workspace build -> Nginx SPA), `admin-web/nginx.conf`, `admin-web/scripts/entrypoint.sh` (runtime API URL injection), and wire `admin-web` on port `8082` in `docker-compose.yml`.
- Done when: `pnpm --filter admin-web typecheck`, `lint`, `build`, and `docker compose build admin-web` pass; all 7 admin dashboard sections work end-to-end.

### Phase 10: Android Mobile App — Expo Setup, Auth, Cars & Reservations (React Native Paper) [STATUS: DONE]
- Goal: Scaffold `mobile-app/` with Expo + Expo Router + React Native Paper consuming `@carpark/shared`, and implement core driver screens.
- Tasks:
  - [x] Initialize `mobile-app/` with Expo TypeScript template (`expo-router`, `react-native-paper`, `@react-native-async-storage/async-storage`, `@stripe/stripe-react-native`, `@carpark/shared` via `workspace:*`).
  - [x] Configure `metro.config.js` (`watchFolders`, `nodeModulesPaths`, symlink support) so Metro resolves `@carpark/shared` cleanly inside the pnpm workspace.
  - [x] Configure `app.json` (Android package `com.carpark.carpark2026`, `@stripe/stripe-react-native` config plugin, `expo-router`, splash/icons — no EAS project ID required).
  - [x] Create `ServiceProvider` (wiring `ApiClient` with `AsyncStorage` token storage + configurable API URL), React Native Paper theme provider, and auth guard/routing.
  - [x] Implement Login and Register screens.
  - [x] Implement authenticated bottom-tab layout (Reservations, Cars, Invoices, Chat, Profile) using React Native Paper components.
  - [x] Implement Reservations tab (paginated list, end reservation) and Create Reservation screen (select user car + available parking lot).
  - [x] Implement Cars tab (user car list, add/edit/delete car modal, license-plate search with link to car owner profile) and Profile tab (view/edit profile, change password, logout).
- Done when: `pnpm --filter mobile-app typecheck` and `pnpm --filter mobile-app lint` pass with zero errors (do NOT run Gradle/APK build).

### Phase 11: Android Mobile App — Stripe Checkout, Live Chat & Local APK Build Script [STATUS: DONE]
- Goal: Complete Stripe PaymentSheet checkout, real-time WebSocket chat, and the standalone local Android APK build script (zero EAS login).
- Tasks:
  - [x] Implement Invoices tab (paginated user invoice list with status badges and "Pay Now" action for `UNPAID` invoices).
  - [x] Implement Stripe Checkout screen (`StripeProvider` initialized from `GET /api/v1/payments/stripe/public-key/`, `initPaymentSheet` + `presentPaymentSheet` using `POST /api/v1/payments/invoices/<id>/pay/` client secret, graceful error/cancel handling, invoice refresh on return).
  - [x] Implement User Public Profile screen (displays shareable user info, direct phone call button via `Linking.openURL`, and "Chat" button).
  - [x] Implement Chat List tab (`ChatHead` records) and Chat Detail screen using `ChatSocketClient` from `@carpark/shared` (real-time send/receive, phone shortcut, auto-scroll).
  - [x] Create `scripts/build-android-apk.sh` (supports `--debug` and `--release`, checks `ANDROID_HOME`/Java, runs `pnpm --filter @carpark/shared build`, `npx expo prebuild --platform android`, and `./gradlew assembleRelease` / `assembleDebug`, copies resulting `.apk` to `mobile-app/dist/`, zero EAS CLI or login).
- Done when: `pnpm --filter mobile-app typecheck`, `pnpm --filter mobile-app lint`, and `bash -n scripts/build-android-apk.sh` pass; user can manually execute `scripts/build-android-apk.sh` to build an installable `.apk`.

### Phase 12: Production Deployment, Test Automation & Documentation [STATUS: DONE]
- Goal: Add production Compose/Nginx routing, unified test/build scripts, and clear project documentation.
- Tasks:
  - [x] Create `deployments/nginx/nginx.conf` (proxying `/api/` and `/ws/` with WebSocket Upgrade headers to Django ASGI, and `/` to Admin Web) and `docker-compose.prod.yml` (MySQL, Adminer, API, invoice-sync worker, Admin Web, Nginx).
  - [x] Create `scripts/test-all.sh` (runs `api` pytest + ruff, `packages/shared` vitest + typecheck + lint, `admin-web` typecheck + lint + build, `mobile-app` typecheck + lint — explicitly skipping Gradle/APK build) and `scripts/build-images.sh`.
  - [x] Write root `README.md` covering prerequisites (`uv`, `pnpm`, Docker, Android SDK for manual APK builds), quickstart, Stripe webhook forwarding via `docker-compose.stripe.yml`, and manual APK build usage.
- Done when: `./scripts/test-all.sh` passes completely, dev Compose stack boots all services healthy, and production Compose config validates (`docker compose -f docker-compose.prod.yml config`).

---

## Unknowns, risks, assumptions

- **Stripe React Native + Expo SDK + Gradle/JDK compatibility**: The host currently has OpenJDK 25 installed (`/usr/lib/jvm/java-25-openjdk-amd64/bin/java`), while Android Gradle Plugin for React Native typically requires **JDK 17**. `scripts/build-android-apk.sh` should check `java -version` and warn clearly if JDK 17 is not active on `JAVA_HOME`.
- **pnpm workspace + Metro (Expo)**: Expo's Metro bundler requires explicit `watchFolders` and symlink resolution (or `node-linker=hoisted` in `.npmrc` if native autolinking hits pnpm symlink edge cases) for `@carpark/shared` and React Native native modules (`@stripe/stripe-react-native`). Verify autolinking config in Phase 10 before manual APK build.
- **Django Channels layer**: Plan uses `InMemoryChannelLayer` for single-process ASGI in dev/single-node deployments to avoid adding a Redis container. If multi-worker ASGI scaling is needed later, swap to `channels_redis` + a Redis service.
- **Legacy billing bug intentionally fixed**: Legacy `PaymentService.calculate_charge` checked `if hour < 0:` (dead branch) instead of `if hour < 1:`; Phase 4 fixes this so `< 1 hour` applies `charge_within_hour`.
- **Android APK testing**: Because Gradle builds freeze the host machine, automated phases only verify TypeScript compilation and linting for `mobile-app`; native Android packaging and Stripe PaymentSheet rendering require manual verification on a device/emulator after running `scripts/build-android-apk.sh`.
