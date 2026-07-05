#!/bin/bash
# Mentora AI Server Startup Script
# Keeps the server running persistently

cd /home/z/my-project

# Kill any existing server
pkill -f "next dev -p 3000" 2>/dev/null
sleep 2

# Start the server
echo "Starting Mentora AI server..."
exec node node_modules/next/dist/bin/next dev -p 3000
