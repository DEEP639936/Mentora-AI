#!/bin/bash
cd /home/z/my-project
export NODE_OPTIONS="--max-old-space-size=512"
while true; do
  echo "[$(date)] Starting Next.js..." >> /tmp/mentora-daemon.log
  node node_modules/.bin/next start -p 3000 -H 0.0.0.0 >> /tmp/mentora-daemon.log 2>&1
  RC=$?
  echo "[$(date)] Next.js exited with code $RC, restarting in 2s..." >> /tmp/mentora-daemon.log
  sleep 2
done
