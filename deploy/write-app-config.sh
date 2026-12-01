#!/bin/sh
set -eu

if [ -z "${GOOGLE_CLIENT_ID:-}" ]; then
  echo "GOOGLE_CLIENT_ID is required by the frontend container." >&2
  exit 1
fi

printf '{"googleClientId":"%s"}\n' "$GOOGLE_CLIENT_ID" > /usr/share/nginx/html/app-config.json
