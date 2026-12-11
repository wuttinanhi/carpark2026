#!/bin/sh
set -eu

CONFIG_PATH="/usr/share/nginx/html/config.js"

if [ -n "${VITE_API_URL:-}" ]; then
  escaped_url=$(printf '%s' "$VITE_API_URL" | sed 's/\\/\\\\/g; s/"/\\"/g')
  printf 'window.__APP_CONFIG__ = { API_URL: "%s" };\n' "$escaped_url" > "$CONFIG_PATH"
elif [ ! -f "$CONFIG_PATH" ]; then
  printf 'window.__APP_CONFIG__ = {};\n' > "$CONFIG_PATH"
fi

exec nginx -g "daemon off;"
