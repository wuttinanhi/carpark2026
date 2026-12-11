# Building the Android APK on a Remote VPS

This guide explains how to provision an Ubuntu/Debian VPS, sync `mobile-app/` and `packages/shared/`, build an Android `.apk` remotely without EAS login, and download the finished artifact to `./output/`.

## Overview of Scripts

- [scripts/vps-build-android-apk.sh](../scripts/vps-build-android-apk.sh): Local entrypoint. Verifies SSH, optionally provisions the VPS, `rsync`s workspace build inputs, runs the remote build, and downloads the `.apk` to `./output/`.
- [scripts/vps-setup-android-env.sh](../scripts/vps-setup-android-env.sh): Remote provisioning script. Checks each dependency first and installs only missing tools, plus configures an 8G swapfile and `vm.swappiness=80`.
- [scripts/vps-remote-build.sh](../scripts/vps-remote-build.sh): Remote build wrapper executed on the VPS after `rsync`. Loads JDK 17/Android SDK environment variables, installs `mobile-app...` dependencies with `pnpm --frozen-lockfile`, and runs [scripts/build-android-apk.sh](../scripts/build-android-apk.sh).
- [scripts/build-android-apk.sh](../scripts/build-android-apk.sh): Builds `@carpark/shared`, runs `CI=1 pnpm exec expo prebuild --platform android`, runs Gradle (`assembleDebug` by default, or `assembleRelease` with `--release`), and copies the `.apk` to `mobile-app/dist/`.

## Prerequisites

- **Local machine**: `ssh` and `rsync` installed, plus a private key with strict permissions:
  ```bash
  chmod 600 ./dev-vps-ssh-keys/id_ed25519
  ```
- **Remote VPS**: Ubuntu/Debian instance with `root` SSH access or a user with passwordless `sudo`.

## Usage Examples

### 1. First-Time Debug APK Build (Default)

Provisions missing dependencies on the VPS, builds `app-debug.apk`, and downloads it to `./output/app-debug.apk`:

```bash
./scripts/vps-build-android-apk.sh <user>@<ip> \
  --private-key=./dev-vps-ssh-keys/id_ed25519
```

### 2. Subsequent Fast Rebuilds (`--skip-setup`)

Skip tool/swap checks once the VPS is provisioned (and reuse cached `node_modules` and `mobile-app/android/` on the VPS):

```bash
./scripts/vps-build-android-apk.sh <user>@<ip> \
  --private-key=./dev-vps-ssh-keys/id_ed25519 --skip-setup
```

### 3. Release APK Build (`--release`)

Pass `--release` to build `app-release.apk` and download it to `./output/app-release.apk`:

```bash
./scripts/vps-build-android-apk.sh <user>@<ip> \
  --private-key=./dev-vps-ssh-keys/id_ed25519 --release
```

### 4. Custom API Base URL (`--api-url`)

Bake `EXPO_PUBLIC_API_URL` into the mobile app bundle (useful when testing on a physical device against your server):

```bash
./scripts/vps-build-android-apk.sh <user>@<ip> \
  --private-key=./dev-vps-ssh-keys/id_ed25519 \
  --skip-setup \
  --api-url=http://<api-host>:8080
```

### 5. Clean Native Prebuild (`--clean`)

Regenerate `mobile-app/android/` cleanly on the VPS (recommended after editing `mobile-app/app.json` or adding/updating native packages):

```bash
./scripts/vps-build-android-apk.sh <user>@<ip> \
  --private-key=./dev-vps-ssh-keys/id_ed25519 --skip-setup --clean
```

## CLI Options (`scripts/vps-build-android-apk.sh`)

| Option | Default | Description |
|--------|---------|-------------|
| `<user>@<ip>` | Required | SSH target (`user@host`) |
| ` --private-key=<path>` | Required | Path to SSH private key |
| `--debug` | Default | Build a debug APK (`app-debug.apk`) |
| `--release` | Off | Build a release APK (`app-release.apk`) |
| `--clean` | Off | Pass `--clean` to `expo prebuild --platform android` |
| `--skip-setup` | Off | Skip running `scripts/vps-setup-android-env.sh` |
| `--remote-dir=<dir>` | `carpark2026-android-build` | Build directory under remote `$HOME` |
| `--output-dir=<dir>` | `./output` | Local directory where the `.apk` is downloaded |
| `--port=<port>` | `22` | Remote SSH port |
| `--api-url=<url>` | Unset | Sets `EXPO_PUBLIC_API_URL` during the remote build |

## What `vps-setup-android-env.sh` Provisions

When run without `--skip-setup`, the VPS setup script checks and installs only missing items:

- **Swap & Swappiness**: Creates an 8G `/swapfile` (persisted in `/etc/fstab`) if no swap is active, sets `vm.swappiness=80`, and persists it in `/etc/sysctl.d/99-android-build-swap.conf`.
  - Override defaults manually on the VPS before running setup if needed:
    ```bash
    SWAP_SIZE_GB=12 SWAPPINESS=90 ./scripts/vps-setup-android-env.sh
    ```
- **Base OS packages**: `curl`, `unzip`, `zip`, `git`, `rsync`, `ca-certificates`, `gnupg`, `build-essential`.
- **Java**: `openjdk-17-jdk` (`/usr/lib/jvm/java-17-openjdk-*`).
- **Node.js & pnpm**: Node.js 22 LTS and `pnpm` 10.
- **Android SDK** (`$HOME/android`): `cmdline-tools`, `platform-tools`, `platforms;android-35`, `platforms;android-36`, `build-tools;35.0.0`, `build-tools;36.0.0`, `ndk;27.1.12297006`, and `cmake;3.22.1`.
- **Shell environment**: Appends `JAVA_HOME`, `ANDROID_HOME`, `ANDROID_SDK_ROOT`, `PNPM_HOME`, and `PATH` to `~/.bashrc` and `~/.profile`.

## Troubleshooting

- **Permission denied / unprotected private key**: Ensure your key is readable only by your user (`chmod 600 ./dev-vps-ssh-keys/id_ed25519`).
- **Gradle OOM on low-RAM VPS**: Verify swap and swappiness on the VPS with:
  ```bash
  ssh -i ./dev-vps-ssh-keys/id_ed25519 <user>@<ip> "swapon --show && sysctl vm.swappiness && free -h"
  ```
- **Stale native Android project after dependency changes**: Re-run with `--clean` so `expo prebuild --clean` regenerates `mobile-app/android/`.
