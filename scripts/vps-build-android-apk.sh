#!/usr/bin/env bash
# Provision a remote VPS (if needed), rsync mobile-app and @carpark/shared,
# build the Android APK remotely, and download it to ./output/.
#
# Usage:
#   ./scripts/vps-build-android-apk.sh <user>@<ip> --private-key=/path/to/key [options]

set -euo pipefail

TARGET=""
PRIVATE_KEY=""
BUILD_MODE="debug"
PREBUILD_CLEAN=false
SKIP_SETUP=false
REMOTE_DIR="carpark2026-android-build"
OUTPUT_DIR="./output"
SSH_PORT="22"
API_URL=""

print_usage() {
  cat <<EOF
Usage: $0 <user>@<ip> --private-key=<path> [options]

Options:
  --private-key=<path>  SSH private key file path (required)
  --debug               Build debug APK (default)
  --release             Build release APK
  --clean               Pass --clean to Expo prebuild
  --skip-setup          Skip checking/installing tools on the VPS
  --remote-dir=<dir>    Remote build directory under \$HOME (default: carpark2026-android-build)
  --output-dir=<dir>    Local directory for downloaded APK (default: ./output)
  --port=<port>         SSH port (default: 22)
  --api-url=<url>       Optional EXPO_PUBLIC_API_URL baked into the mobile build
  -h, --help            Show this help message and exit
EOF
}

while [ "$#" -gt 0 ]; do
  case "$1" in
    --private-key=*)
      PRIVATE_KEY="${1#--private-key=}"
      ;;
    --private-key)
      shift
      if [ "$#" -eq 0 ]; then
        echo "Error: --private-key requires a path argument." >&2
        exit 1
      fi
      PRIVATE_KEY="$1"
      ;;
    --release)
      BUILD_MODE="release"
      ;;
    --debug)
      BUILD_MODE="debug"
      ;;
    --clean)
      PREBUILD_CLEAN=true
      ;;
    --skip-setup)
      SKIP_SETUP=true
      ;;
    --remote-dir=*)
      REMOTE_DIR="${1#--remote-dir=}"
      ;;
    --output-dir=*)
      OUTPUT_DIR="${1#--output-dir=}"
      ;;
    --port=*)
      SSH_PORT="${1#--port=}"
      ;;
    --api-url=*)
      API_URL="${1#--api-url=}"
      ;;
    -h|--help)
      print_usage
      exit 0
      ;;
    -*)
      echo "Error: Unknown option: $1" >&2
      print_usage >&2
      exit 1
      ;;
    *)
      if [ -z "$TARGET" ]; then
        TARGET="$1"
      else
        echo "Error: Unexpected positional argument: $1" >&2
        print_usage >&2
        exit 1
      fi
      ;;
  esac
  shift
done

if [ -z "$TARGET" ] || [[ "$TARGET" != *@* ]]; then
  echo "Error: Target must be specified as <user>@<ip>." >&2
  print_usage >&2
  exit 1
fi

if [ -z "$PRIVATE_KEY" ]; then
  echo "Error: --private-key=/path/to/private/key is required." >&2
  print_usage >&2
  exit 1
fi

if [ ! -f "$PRIVATE_KEY" ]; then
  echo "Error: Private key file not found: $PRIVATE_KEY" >&2
  exit 1
fi

for cmd in ssh rsync; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: Required local command '$cmd' is not installed." >&2
    exit 1
  fi
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"
REMOTE_DIR="${REMOTE_DIR#~/}"

SSH_OPTS=(
  -i "$PRIVATE_KEY"
  -p "$SSH_PORT"
  -o BatchMode=yes
  -o StrictHostKeyChecking=accept-new
  -o ServerAliveInterval=30
  -o ServerAliveCountMax=10
)
RSYNC_RSH="ssh -i $(printf '%q' "$PRIVATE_KEY") -p $(printf '%q' "$SSH_PORT") -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -o ServerAliveCountMax=10"

echo "==> Verifying SSH connectivity to ${TARGET}"
ssh "${SSH_OPTS[@]}" "$TARGET" "mkdir -p '${REMOTE_DIR}/scripts' '${REMOTE_DIR}/admin-web' '${REMOTE_DIR}/packages/shared' '${REMOTE_DIR}/mobile-app'"

if [ "$SKIP_SETUP" = false ]; then
  echo "==> Syncing and running VPS setup script"
  rsync -az -e "$RSYNC_RSH" \
    "${ROOT_DIR}/scripts/vps-setup-android-env.sh" \
    "${TARGET}:${REMOTE_DIR}/scripts/"
  ssh "${SSH_OPTS[@]}" "$TARGET" "chmod +x '${REMOTE_DIR}/scripts/vps-setup-android-env.sh' && bash '${REMOTE_DIR}/scripts/vps-setup-android-env.sh'"
fi

echo "==> Syncing workspace manifests, @carpark/shared, and mobile-app to VPS"
rsync -az -e "$RSYNC_RSH" \
  "${ROOT_DIR}/package.json" \
  "${ROOT_DIR}/pnpm-workspace.yaml" \
  "${ROOT_DIR}/pnpm-lock.yaml" \
  "${ROOT_DIR}/.npmrc" \
  "${ROOT_DIR}/tsconfig.base.json" \
  "${TARGET}:${REMOTE_DIR}/"

rsync -az -e "$RSYNC_RSH" \
  "${ROOT_DIR}/admin-web/package.json" \
  "${TARGET}:${REMOTE_DIR}/admin-web/"

rsync -az --delete -e "$RSYNC_RSH" \
  --exclude='node_modules/' \
  --exclude='dist/' \
  "${ROOT_DIR}/packages/shared/" \
  "${TARGET}:${REMOTE_DIR}/packages/shared/"

rsync -az --delete -e "$RSYNC_RSH" \
  --exclude='node_modules/' \
  --exclude='.expo/' \
  --exclude='android/' \
  --exclude='ios/' \
  --exclude='dist/' \
  "${ROOT_DIR}/mobile-app/" \
  "${TARGET}:${REMOTE_DIR}/mobile-app/"

rsync -az -e "$RSYNC_RSH" \
  "${ROOT_DIR}/scripts/build-android-apk.sh" \
  "${ROOT_DIR}/scripts/vps-remote-build.sh" \
  "${TARGET}:${REMOTE_DIR}/scripts/"

REMOTE_BUILD_ARGS=("--${BUILD_MODE}")
if [ "$PREBUILD_CLEAN" = true ]; then
  REMOTE_BUILD_ARGS+=("--clean")
fi
if [ -n "$API_URL" ]; then
  REMOTE_BUILD_ARGS+=("--api-url=${API_URL}")
fi

REMOTE_BUILD_CMD="chmod +x $(printf '%q' "${REMOTE_DIR}/scripts/build-android-apk.sh") $(printf '%q' "${REMOTE_DIR}/scripts/vps-remote-build.sh") && bash $(printf '%q' "${REMOTE_DIR}/scripts/vps-remote-build.sh")"
for build_arg in "${REMOTE_BUILD_ARGS[@]}"; do
  REMOTE_BUILD_CMD+=" $(printf '%q' "$build_arg")"
done

echo "==> Starting remote Android APK build (${BUILD_MODE})"
ssh "${SSH_OPTS[@]}" "$TARGET" "$REMOTE_BUILD_CMD"

APK_NAME="app-${BUILD_MODE}.apk"
mkdir -p "$OUTPUT_DIR"

echo "==> Downloading ${APK_NAME} to ${OUTPUT_DIR}/"
rsync -az --progress -e "$RSYNC_RSH" \
  "${TARGET}:${REMOTE_DIR}/mobile-app/dist/${APK_NAME}" \
  "${OUTPUT_DIR}/${APK_NAME}"

echo ""
echo "Downloaded APK:"
ls -lh "${OUTPUT_DIR}/${APK_NAME}"
