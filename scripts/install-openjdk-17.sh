#!/usr/bin/env bash
# Install OpenJDK 17 (Ubuntu/Debian) and optionally set it as the default JDK
# for Android Gradle builds.
#
# Usage:
#   ./scripts/install-openjdk-17.sh                # Install (if missing) and set as default
#   ./scripts/install-openjdk-17.sh --keep-default # Install only; do not change system default

set -euo pipefail

SET_DEFAULT=true

for arg in "$@"; do
  case "$arg" in
    --keep-default)
      SET_DEFAULT=false
      ;;
    -h|--help)
      echo "Usage: $0 [--keep-default]"
      echo "  --keep-default  Install openjdk-17-jdk without changing update-alternatives"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: $0 [--keep-default]" >&2
      exit 1
      ;;
  esac
done

if ! command -v apt-get >/dev/null 2>&1; then
  echo "Error: apt-get not found. This script supports Ubuntu/Debian systems." >&2
  exit 1
fi

if dpkg -s openjdk-17-jdk >/dev/null 2>&1; then
  echo "openjdk-17-jdk is already installed."
else
  echo "Installing openjdk-17-jdk..."
  sudo apt-get update
  sudo apt-get install -y openjdk-17-jdk
fi

ARCH="$(dpkg --print-architecture)"
JDK17_HOME="/usr/lib/jvm/java-17-openjdk-${ARCH}"

if [ ! -d "$JDK17_HOME" ]; then
  echo "Error: Expected JDK 17 directory not found at ${JDK17_HOME}" >&2
  exit 1
fi

if [ "$SET_DEFAULT" = true ]; then
  echo "Setting OpenJDK 17 as default via update-alternatives..."
  sudo update-alternatives --set java "${JDK17_HOME}/bin/java"
  if [ -x "${JDK17_HOME}/bin/javac" ]; then
    sudo update-alternatives --set javac "${JDK17_HOME}/bin/javac"
  fi
fi

echo ""
echo "Active Java version:"
java -version
echo ""
echo "To export JAVA_HOME in your current shell:"
echo "  export JAVA_HOME=${JDK17_HOME}"
