#!/bin/bash
# Custom dev script for space-z.ai platform
# The platform's /start.sh will execute this during boot
# Uses bun for speed and compatibility with the platform's toolchain

echo "[DEV] Starting Mentora AI..."

cd /home/z/my-project

# Kill any existing Next.js process on port 3000
if command -v lsof &>/dev/null; then
  EXISTING_PID=$(lsof -ti:3000 2>/dev/null || true)
  if [ -n "$EXISTING_PID" ]; then
    echo "[DEV] Killing existing process on port 3000 (PID: $EXISTING_PID)..."
    kill -9 $EXISTING_PID 2>/dev/null || true
    sleep 1
  fi
elif command -v fuser &>/dev/null; then
  fuser -k 3000/tcp 2>/dev/null || true
  sleep 1
fi

# ── Read z-ai platform config and export as env vars ────────────────────────
if [ -f "/etc/.z-ai-config" ]; then
  echo "[DEV] Loading z-ai platform config..."
  export ZAI_BASE_URL=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.baseUrl||'')")
  export ZAI_API_KEY=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.apiKey||'')")
  export ZAI_CHAT_ID=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.chatId||'')")
  export ZAI_USER_ID=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.userId||'')")
  export ZAI_TOKEN=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.token||'')")
  echo "[DEV] z-ai config loaded: baseUrl=$ZAI_BASE_URL chatId=$ZAI_CHAT_ID"
else
  echo "[DEV] No z-ai config found at /etc/.z-ai-config"
fi

# ── Install dependencies ──────────────────────────────────────────────────────
# Prefer bun (faster, platform-native), fall back to npm
INSTALL_SUCCESS=false
if [ ! -d "node_modules" ] || [ ! -f "node_modules/.package-lock.json" ]; then
  if command -v bun &>/dev/null; then
    echo "[DEV] Installing dependencies with bun..."
    if bun install 2>&1; then
      INSTALL_SUCCESS=true
    else
      echo "[DEV] bun install failed, trying npm..."
    fi
  fi
  if [ "$INSTALL_SUCCESS" = "false" ] && command -v npm &>/dev/null; then
    echo "[DEV] Installing dependencies with npm..."
    if npm install --legacy-peer-deps 2>&1; then
      INSTALL_SUCCESS=true
    elif npm install 2>&1; then
      INSTALL_SUCCESS=true
    fi
  fi
  if [ "$INSTALL_SUCCESS" = "false" ]; then
    echo "[DEV] WARNING: Dependency installation may have issues, continuing anyway..."
  fi
else
  echo "[DEV] node_modules already exists, skipping install"
fi

# ── Build the Next.js app for production ──────────────────────────────────────
# Production mode is faster and more stable than dev mode
BUILD_SUCCESS=false
echo "[DEV] Building Next.js app..."
if command -v bun &>/dev/null; then
  if bun run build 2>&1; then
    BUILD_SUCCESS=true
  else
    echo "[DEV] bun build failed, trying npm..."
  fi
fi
if [ "$BUILD_SUCCESS" = "false" ] && command -v npm &>/dev/null; then
  if npm run build 2>&1; then
    BUILD_SUCCESS=true
  fi
fi

# If build failed but .next directory exists from a previous build, try to continue
if [ "$BUILD_SUCCESS" = "false" ]; then
  if [ -d ".next" ] && [ -f ".next/BUILD_ID" ]; then
    echo "[DEV] WARNING: Build failed, but found existing .next directory. Attempting to start with previous build..."
  else
    echo "[DEV] ERROR: Build failed and no previous build found. Attempting dev mode as fallback..."
    exec npx next dev -p 3000 -H 0.0.0.0
  fi
fi

# ── Start the production server on port 3000 ──────────────────────────────────
# Use exec so the process replaces this shell — the platform's process manager
# will keep it alive as long as the parent subshell is alive
echo "[DEV] Starting Next.js production server on port 3000..."
exec npx next start -p 3000 -H 0.0.0.0
