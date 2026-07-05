#!/bin/bash
cd /home/z/my-project

# Kill anything on port 3000
fuser -k 3000/tcp 2>/dev/null || true
sleep 1

# Start Next.js
exec npx next start -p 3000 -H 0.0.0.0
