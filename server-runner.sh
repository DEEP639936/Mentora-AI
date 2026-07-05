#!/bin/bash
# Simple process supervisor - keeps Next.js alive
cd /home/z/my-project

while true; do
  echo "[$(date)] Starting Next.js server..."
  npx next start -p 3000 -H 0.0.0.0 2>&1
  EXIT_CODE=$?
  echo "[$(date)] Next.js exited with code $EXIT_CODE, restarting in 3s..."
  sleep 3
done
