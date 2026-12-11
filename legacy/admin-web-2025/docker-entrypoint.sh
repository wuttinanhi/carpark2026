#!/bin/sh

# Get VITE_API_URL environment variable
API_URL=${VITE_API_URL:-"http://localhost:80"}

# Write to /usr/src/app/dist/api.txt
echo "$API_URL" > /usr/src/app/dist/api.txt

echo "API URL written to /usr/src/app/dist/api.txt: $API_URL"

# Execute the original command
exec "$@"
