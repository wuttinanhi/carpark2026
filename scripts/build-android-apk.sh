#!/usr/bin/env bash
# Standalone local Android APK build script (zero EAS CLI or EAS login required).
#
# Usage:
#   ./scripts/build-android-apk.sh [--release | --debug] [--clean]
#   ./scripts/build-android-apk.sh -h | --help

set -euo pipefail

BUILD_MODE="debug"
PREBUILD_CLEAN=false

print_usage() {
  cat <<EOF
Usage: $0 [--debug | --release] [--clean] [-h | --help]

Builds an installable Android APK locally using Expo prebuild and Gradle
without EAS CLI or EAS login.

Options:
  --debug     Build a debug APK (default)
  --release   Build a release APK
  --clean     Pass --clean to 'pnpm exec expo prebuild --platform android'
  -h, --help  Show this help message and exit
EOF
}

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
    -h|--help)
      print_usage
      exit 0
      ;;
    *)
      echo "Error: Unknown option: $arg" >&2
      print_usage >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

# 1. Verify Android SDK location
if [ -z "${ANDROID_HOME:-}" ]; then
  if [ -d "${HOME}/android" ]; then
    export ANDROID_HOME="${HOME}/android"
  elif [ -d "${HOME}/Android/Sdk" ]; then
    export ANDROID_HOME="${HOME}/Android/Sdk"
  fi
fi

if [ -z "${ANDROID_HOME:-}" ] || [ ! -d "${ANDROID_HOME}" ]; then
  echo "Error: ANDROID_HOME is not set or does not exist." >&2
  echo "Install the Android SDK and export ANDROID_HOME (for example, \$HOME/android)." >&2
  exit 1
fi
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"

# 2. Verify JDK 17 (auto-select /usr/lib/jvm/java-17-openjdk-* if active java is not 17)
get_java_major_version() {
  if ! command -v java >/dev/null 2>&1; then
    echo ""
    return
  fi
  local version_line
  version_line="$(java -version 2>&1 | head -n 1 || true)"
  if [[ "$version_line" =~ \"([0-9]+) ]]; then
    echo "${BASH_REMATCH[1]}"
  else
    echo ""
  fi
}

JAVA_MAJOR="$(get_java_major_version)"
if [ "$JAVA_MAJOR" != "17" ]; then
  FOUND_JDK17=""
  for candidate in /usr/lib/jvm/java-17-openjdk-*; do
    if [ -x "${candidate}/bin/java" ]; then
      FOUND_JDK17="$candidate"
      break
    fi
  done

  if [ -n "$FOUND_JDK17" ]; then
    echo "Switching JAVA_HOME to JDK 17 at ${FOUND_JDK17}..."
    export JAVA_HOME="$FOUND_JDK17"
    export PATH="${JAVA_HOME}/bin:${PATH}"
  else
    echo "Error: JDK 17 is required for Android Gradle builds (active java version: ${JAVA_MAJOR:-none})." >&2
    echo "Run ./scripts/install-openjdk-17.sh and then re-run this build script." >&2
    exit 1
  fi
fi

echo "Using ANDROID_HOME=${ANDROID_HOME}"
echo "Using JAVA_HOME=${JAVA_HOME:-$(dirname "$(dirname "$(command -v java)")")}"
echo "Using EXPO_PUBLIC_API_URL=${EXPO_PUBLIC_API_URL:-<default http://10.0.2.2:8080>}"
echo "Build mode: ${BUILD_MODE}"

# Persist EXPO_PUBLIC_API_URL in mobile-app/.env.local when provided via env so Expo CLI
# always loads it inside Gradle tasks even if a daemon was reused.
ENV_LOCAL_FILE="${ROOT_DIR}/mobile-app/.env.local"
if [ -n "${EXPO_PUBLIC_API_URL:-}" ]; then
  printf 'EXPO_PUBLIC_API_URL=%s\n' "${EXPO_PUBLIC_API_URL}" > "$ENV_LOCAL_FILE"
fi

# 3. Build shared workspace package
cd "$ROOT_DIR"
pnpm --filter @carpark/shared build

# 4. Generate native Android project via Expo prebuild
cd "${ROOT_DIR}/mobile-app"
if [ "$PREBUILD_CLEAN" = true ]; then
  CI=1 pnpm exec expo prebuild --platform android --clean
else
  CI=1 pnpm exec expo prebuild --platform android
fi

# 5. Assemble APK with Gradle
cd "${ROOT_DIR}/mobile-app/android"
if [ "$BUILD_MODE" = "debug" ]; then
  GRADLE_TASK="assembleDebug"
  SOURCE_APK="app/build/outputs/apk/debug/app-debug.apk"
  APK_NAME="app-debug.apk"
else
  GRADLE_TASK="assembleRelease"
  SOURCE_APK="app/build/outputs/apk/release/app-release.apk"
  APK_NAME="app-release.apk"
fi

# Clear stale Metro and generated JS bundle/APK caches so EXPO_PUBLIC_* env changes
# are always freshly embedded without forcing a full native C++ rebuild.
rm -rf \
  "${ROOT_DIR}/mobile-app/android/app/build/generated/assets/createBundle"* \
  "${ROOT_DIR}/mobile-app/android/app/build/intermediates/assets" \
  "${ROOT_DIR}/mobile-app/android/app/build/intermediates/compressed_assets" \
  "${ROOT_DIR}/mobile-app/android/app/build/outputs/apk/${BUILD_MODE}" \
  /tmp/metro-* \
  /tmp/haste-map-*

./gradlew --no-daemon "$GRADLE_TASK"

if [ ! -f "$SOURCE_APK" ]; then
  echo "Error: Expected APK not found at ${ROOT_DIR}/mobile-app/android/${SOURCE_APK}" >&2
  exit 1
fi

BUNDLE_FILE="${ROOT_DIR}/mobile-app/android/app/build/generated/assets/createBundleReleaseJsAndAssets/index.android.bundle"
if [ "$BUILD_MODE" = "release" ] && [ -n "${EXPO_PUBLIC_API_URL:-}" ] && [ -f "$BUNDLE_FILE" ]; then
  if ! grep -aFq -- "${EXPO_PUBLIC_API_URL}" "$BUNDLE_FILE"; then
    echo "Error: EXPO_PUBLIC_API_URL (${EXPO_PUBLIC_API_URL}) was not embedded in ${BUNDLE_FILE}." >&2
    exit 1
  fi
  echo "Verified EXPO_PUBLIC_API_URL embedded in release bundle: ${EXPO_PUBLIC_API_URL}"
fi

# 6. Copy resulting APK into mobile-app/dist/
DIST_DIR="${ROOT_DIR}/mobile-app/dist"
mkdir -p "$DIST_DIR"
OUTPUT_APK="${DIST_DIR}/${APK_NAME}"
cp "$SOURCE_APK" "$OUTPUT_APK"

echo ""
echo "APK built successfully: ${OUTPUT_APK}"
