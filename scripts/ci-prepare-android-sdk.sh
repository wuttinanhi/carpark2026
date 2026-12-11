#!/usr/bin/env bash
# Ensure required Android SDK licenses and packages are ready on CI runners.
# Usage: ./scripts/ci-prepare-android-sdk.sh

set -euo pipefail

ANDROID_SDK_DIR="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [ -z "$ANDROID_SDK_DIR" ] || [ ! -d "$ANDROID_SDK_DIR" ]; then
  echo "Error: ANDROID_HOME or ANDROID_SDK_ROOT must point to an existing Android SDK directory." >&2
  exit 1
fi

find_sdkmanager() {
  local candidate
  for candidate in \
    "${ANDROID_SDK_DIR}/cmdline-tools/latest/bin/sdkmanager" \
    "${ANDROID_SDK_DIR}/tools/bin/sdkmanager"; do
    if [ -x "$candidate" ]; then
      echo "$candidate"
      return 0
    fi
  done

  if command -v sdkmanager >/dev/null 2>&1; then
    command -v sdkmanager
    return 0
  fi

  return 1
}

SDKMANAGER="$(find_sdkmanager || true)"
if [ -z "$SDKMANAGER" ]; then
  echo "Error: sdkmanager could not be found under ${ANDROID_SDK_DIR} or PATH." >&2
  exit 1
fi

accept_licenses() {
  set +o pipefail
  yes | "$SDKMANAGER" --sdk_root="$ANDROID_SDK_DIR" --licenses >/dev/null 2>&1 || true
  set -o pipefail
}

echo "Using Android SDK at ${ANDROID_SDK_DIR} (${SDKMANAGER})"
accept_licenses

REQUIRED_PACKAGES=(
  "platform-tools"
  "platforms;android-35"
  "platforms;android-36"
  "build-tools;35.0.0"
  "build-tools;36.0.0"
  "ndk;27.1.12297006"
  "cmake;3.22.1"
)

MISSING_PACKAGES=()
[ -d "${ANDROID_SDK_DIR}/platform-tools" ] || MISSING_PACKAGES+=("${REQUIRED_PACKAGES[0]}")
[ -d "${ANDROID_SDK_DIR}/platforms/android-35" ] || MISSING_PACKAGES+=("${REQUIRED_PACKAGES[1]}")
[ -d "${ANDROID_SDK_DIR}/platforms/android-36" ] || MISSING_PACKAGES+=("${REQUIRED_PACKAGES[2]}")
[ -d "${ANDROID_SDK_DIR}/build-tools/35.0.0" ] || MISSING_PACKAGES+=("${REQUIRED_PACKAGES[3]}")
[ -d "${ANDROID_SDK_DIR}/build-tools/36.0.0" ] || MISSING_PACKAGES+=("${REQUIRED_PACKAGES[4]}")
[ -d "${ANDROID_SDK_DIR}/ndk/27.1.12297006" ] || MISSING_PACKAGES+=("${REQUIRED_PACKAGES[5]}")
[ -d "${ANDROID_SDK_DIR}/cmake/3.22.1" ] || MISSING_PACKAGES+=("${REQUIRED_PACKAGES[6]}")

if [ "${#MISSING_PACKAGES[@]}" -gt 0 ]; then
  echo "Installing missing Android SDK packages: ${MISSING_PACKAGES[*]}"
  "$SDKMANAGER" --sdk_root="$ANDROID_SDK_DIR" "${MISSING_PACKAGES[@]}"
else
  echo "All required Android SDK packages are already installed."
fi
