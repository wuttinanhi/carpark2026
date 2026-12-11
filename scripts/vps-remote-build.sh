#!/usr/bin/env bash
# Remote Android APK build entrypoint executed on the VPS after rsync.
#
# Usage:
#   ./scripts/vps-remote-build.sh [--release | --debug] [--clean] [--api-url=<url>]

set -euo pipefail

BUILD_MODE="debug"
PREBUILD_CLEAN=false
API_URL=""

for arg in "$@"; do
  case "$arg" in
    --release)
      BUILD_MODE="release"
      ;;
    --debug)
      BUILD_MODE="debug"
      ;;
    --clean)
      PREBUILD_CLEAN=true
      ;;
    --api-url=*)
      API_URL="${arg#--api-url=}"
      ;;
    -h|--help)
      echo "Usage: $0 [--debug | --release] [--clean] [--api-url=<url>]"
      exit 0
      ;;
    *)
      echo "Error: Unknown option: $arg" >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

for candidate in /usr/lib/jvm/java-17-openjdk-*; do
  if [ -x "${candidate}/bin/java" ]; then
    export JAVA_HOME="$candidate"
    break
  fi
done

export ANDROID_HOME="${ANDROID_HOME:-${HOME}/android}"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME}}"
export PNPM_HOME="${PNPM_HOME:-${HOME}/.local/share/pnpm}"
export PATH="${JAVA_HOME:+${JAVA_HOME}/bin:}${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools:${PNPM_HOME}:${PATH}"
export CI=1

if [ -n "$API_URL" ]; then
  export EXPO_PUBLIC_API_URL="$API_URL"
  printf 'EXPO_PUBLIC_API_URL=%s\n' "$API_URL" > "${ROOT_DIR}/mobile-app/.env.local"
else
  rm -f "${ROOT_DIR}/mobile-app/.env.local"
fi

cd "$ROOT_DIR"

echo "==> Installing workspace dependencies for mobile-app"
pnpm install --frozen-lockfile --filter mobile-app...

BUILD_ARGS=("--${BUILD_MODE}")
if [ "$PREBUILD_CLEAN" = true ]; then
  BUILD_ARGS+=("--clean")
fi

echo "==> Running build-android-apk.sh ${BUILD_ARGS[*]}"
"${ROOT_DIR}/scripts/build-android-apk.sh" "${BUILD_ARGS[@]}"
