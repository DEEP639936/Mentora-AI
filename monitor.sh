#!/bin/bash
cd /home/z/my-project
export NODE_OPTIONS="--max-old-space-size=512"
while true; do
  npx next start -p 3000 -H 0.0.0.0 2>&1 | tee -a /tmp/nextjs-full.log
  echo "[$(date)] EXIT CODE: $? - restarting in 2s" >> /tmp/nextjs-full.log
  sleep 2
done
