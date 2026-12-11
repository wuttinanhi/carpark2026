#!/bin/bash
set -e

# Check if PORT is set, otherwise default to 5000
if [ -z "$PORT" ]; then
    echo "PORT is not set. Defaulting to 5000."
    PORT=5000
fi

# Execute the gunicorn command
exec gunicorn --bind "0.0.0.0:$PORT" --workers 1 --threads 4 --timeout 90 main:app
