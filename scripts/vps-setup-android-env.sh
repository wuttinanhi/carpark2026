#!/usr/bin/env bash
# Provision an Ubuntu/Debian VPS with all dependencies required to build the
# Android APK (OpenJDK 17, Node.js 22+, pnpm 10+, Android SDK & NDK).
# Checks each required tool first and installs only what is missing.
#
# Usage:
#   ./scripts/vps-setup-android-env.sh

set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
APT_UPDATED=false

run_privileged() {
  if [ "$(id -u)" -eq 0 ]; then
    "$@"
  elif command -v sudo >/dev/null 2>&1; then
    sudo "$@"
  else
    echo "Error: Root privileges or sudo are required to install system packages." >&2
    exit 1
  fi
}

apt_ensure() {
  local missing=()
  local pkg
  for pkg in "$@"; do
    if ! dpkg -s "$pkg" >/dev/null 2>&1; then
      missing+=("$pkg")
    fi
  done

  if [ "${#missing[@]}" -eq 0 ]; then
    return 0
  fi

  if [ "$APT_UPDATED" = false ]; then
    echo "Updating apt package index..."
    run_privileged apt-get update -y
    APT_UPDATED=true
  fi

  echo "Installing missing apt packages: ${missing[*]}"
  run_privileged apt-get install -y "${missing[@]}"
}

echo "==> Checking swap and vm.swappiness"
SWAP_SIZE_GB="${SWAP_SIZE_GB:-8}"
SWAPPINESS="${SWAPPINESS:-80}"

if [ -z "$(swapon --show --noheadings 2>/dev/null || true)" ]; then
  if [ ! -f /swapfile ]; then
    echo "Creating ${SWAP_SIZE_GB}G swapfile at /swapfile..."
    if ! run_privileged fallocate -l "${SWAP_SIZE_GB}G" /swapfile 2>/dev/null; then
      run_privileged dd if=/dev/zero of=/swapfile bs=1M count="$((SWAP_SIZE_GB * 1024))" status=progress
    fi
    run_privileged chmod 600 /swapfile
    run_privileged mkswap /swapfile
  fi
  run_privileged swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab 2>/dev/null; then
    printf '/swapfile none swap sw 0 0\n' | run_privileged tee -a /etc/fstab >/dev/null
  fi
else
  echo "Swap is already active."
fi

echo "Setting vm.swappiness=${SWAPPINESS}..."
run_privileged sysctl -w "vm.swappiness=${SWAPPINESS}" >/dev/null
printf 'vm.swappiness=%s\n' "$SWAPPINESS" | run_privileged tee /etc/sysctl.d/99-android-build-swap.conf >/dev/null

echo "==> Checking base OS packages"
if ! command -v apt-get >/dev/null 2>&1; then
  echo "Error: apt-get not found. This setup script supports Ubuntu/Debian." >&2
  exit 1
fi
apt_ensure curl unzip zip git rsync ca-certificates gnupg build-essential

echo "==> Checking OpenJDK 17"
JDK17_HOME=""
for candidate in /usr/lib/jvm/java-17-openjdk-*; do
  if [ -x "${candidate}/bin/java" ]; then
    JDK17_HOME="$candidate"
    break
  fi
done

if [ -z "$JDK17_HOME" ]; then
  apt_ensure openjdk-17-jdk
  for candidate in /usr/lib/jvm/java-17-openjdk-*; do
    if [ -x "${candidate}/bin/java" ]; then
      JDK17_HOME="$candidate"
      break
    fi
  done
fi

if [ -z "$JDK17_HOME" ]; then
  echo "Error: OpenJDK 17 installation could not be located under /usr/lib/jvm/." >&2
  exit 1
fi

export JAVA_HOME="$JDK17_HOME"
export PATH="${JAVA_HOME}/bin:${PATH}"
echo "OpenJDK 17 ready at ${JAVA_HOME}"

echo "==> Checking Node.js (>= 20)"
get_node_major() {
  if ! command -v node >/dev/null 2>&1; then
    echo "0"
    return
  fi
  local ver
  ver="$(node -v 2>/dev/null || echo "v0")"
  ver="${ver#v}"
  echo "${ver%%.*}"
}

NODE_MAJOR="$(get_node_major)"
if [ "${NODE_MAJOR:-0}" -lt 20 ]; then
  echo "Installing Node.js 22 LTS..."
  NODESOURCE_TMP="$(mktemp)"
  curl -fsSL https://deb.nodesource.com/setup_22.x -o "$NODESOURCE_TMP"
  run_privileged bash "$NODESOURCE_TMP"
  rm -f "$NODESOURCE_TMP"
  run_privileged apt-get install -y nodejs
fi
echo "Node.js ready: $(node -v)"

echo "==> Checking pnpm (>= 10)"
export PNPM_HOME="${PNPM_HOME:-${HOME}/.local/share/pnpm}"
export PATH="${PNPM_HOME}:${PATH}"

get_pnpm_major() {
  if ! command -v pnpm >/dev/null 2>&1; then
    echo "0"
    return
  fi
  local ver
  ver="$(pnpm -v 2>/dev/null || echo "0")"
  echo "${ver%%.*}"
}

PNPM_MAJOR="$(get_pnpm_major)"
if [ "${PNPM_MAJOR:-0}" -lt 10 ]; then
  echo "Installing pnpm 10..."
  if command -v corepack >/dev/null 2>&1; then
    run_privileged corepack enable || true
    corepack prepare pnpm@10.33.2 --activate || true
  fi
  PNPM_MAJOR="$(get_pnpm_major)"
  if [ "${PNPM_MAJOR:-0}" -lt 10 ]; then
    PNPM_TMP="$(mktemp)"
    curl -fsSL https://get.pnpm.io/install.sh -o "$PNPM_TMP"
    ENV_PNPM_VERSION="10.33.2" SHELL="$(command -v bash)" sh "$PNPM_TMP"
    rm -f "$PNPM_TMP"
    export PATH="${PNPM_HOME}:${PATH}"
  fi
fi
echo "pnpm ready: $(pnpm -v)"

echo "==> Checking Android SDK Command-Line Tools"
export ANDROID_HOME="${ANDROID_HOME:-${HOME}/android}"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-${ANDROID_HOME}}"
SDKMANAGER="${ANDROID_HOME}/cmdline-tools/latest/bin/sdkmanager"

if [ ! -x "$SDKMANAGER" ]; then
  echo "Downloading Android command-line tools..."
  CMDLINE_ZIP="$(mktemp --suffix=.zip)"
  CMDLINE_STAGE="$(mktemp -d)"
  curl -fsSL "https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip" -o "$CMDLINE_ZIP"
  unzip -q "$CMDLINE_ZIP" -d "$CMDLINE_STAGE"
  mkdir -p "${ANDROID_HOME}/cmdline-tools"
  rm -rf "${ANDROID_HOME}/cmdline-tools/latest"
  mv "${CMDLINE_STAGE}/cmdline-tools" "${ANDROID_HOME}/cmdline-tools/latest"
  rm -rf "$CMDLINE_ZIP" "$CMDLINE_STAGE"
fi

export PATH="${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools:${PATH}"

echo "==> Checking Android SDK packages & licenses"
{
  set +o pipefail
  yes | "$SDKMANAGER" --sdk_root="$ANDROID_HOME" --licenses >/dev/null 2>&1 || true
}

MISSING_SDK_PACKAGES=()
[ -d "${ANDROID_HOME}/platform-tools" ] || MISSING_SDK_PACKAGES+=("platform-tools")
[ -d "${ANDROID_HOME}/platforms/android-35" ] || MISSING_SDK_PACKAGES+=("platforms;android-35")
[ -d "${ANDROID_HOME}/platforms/android-36" ] || MISSING_SDK_PACKAGES+=("platforms;android-36")
[ -d "${ANDROID_HOME}/build-tools/35.0.0" ] || MISSING_SDK_PACKAGES+=("build-tools;35.0.0")
[ -d "${ANDROID_HOME}/build-tools/36.0.0" ] || MISSING_SDK_PACKAGES+=("build-tools;36.0.0")
[ -d "${ANDROID_HOME}/ndk/27.1.12297006" ] || MISSING_SDK_PACKAGES+=("ndk;27.1.12297006")
[ -d "${ANDROID_HOME}/cmake/3.22.1" ] || MISSING_SDK_PACKAGES+=("cmake;3.22.1")

if [ "${#MISSING_SDK_PACKAGES[@]}" -gt 0 ]; then
  echo "Installing missing Android SDK packages: ${MISSING_SDK_PACKAGES[*]}"
  "$SDKMANAGER" --sdk_root="$ANDROID_HOME" "${MISSING_SDK_PACKAGES[@]}"
else
  echo "All required Android SDK packages are already installed."
fi

append_env_block() {
  local rc_file="$1"
  touch "$rc_file"
  if grep -q "# >>> carpark-android-env >>>" "$rc_file"; then
    return 0
  fi
  cat >>"$rc_file" <<EOF

# >>> carpark-android-env >>>
export JAVA_HOME="${JAVA_HOME}"
export ANDROID_HOME="${ANDROID_HOME}"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT}"
export PNPM_HOME="${PNPM_HOME}"
export PATH="\${JAVA_HOME}/bin:\${ANDROID_HOME}/cmdline-tools/latest/bin:\${ANDROID_HOME}/platform-tools:\${PNPM_HOME}:\${PATH}"
# <<< carpark-android-env <<<
EOF
}

append_env_block "${HOME}/.bashrc"
append_env_block "${HOME}/.profile"

echo ""
echo "==> VPS Android build environment ready:"
java -version 2>&1 | head -n 1
echo "node: $(node -v)"
echo "pnpm: $(pnpm -v)"
echo "ANDROID_HOME: ${ANDROID_HOME}"
echo "vm.swappiness: $(sysctl -n vm.swappiness)"
swapon --show
