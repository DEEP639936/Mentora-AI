#!/bin/bash
# Build script for space-z.ai platform deployment
# Called by the platform's deployment API (POST /deploy on port 12600)
# This script builds the Next.js app and creates a deployment artifact tarball

# Log everything to a file for debugging
BUILD_LOG="/tmp/build_sh.log"
exec > >(tee -a "$BUILD_LOG") 2>&1

echo "[BUILD] ========================================"
echo "[BUILD] Starting Mentora AI build process..."
echo "[BUILD] Arguments: $@"
echo "[BUILD] PWD: $(pwd)"

# ── Save the deploy API's BUILD_ID BEFORE the build overwrites it ────────────
# The deploy API sets BUILD_ID as an env var (a Unix timestamp like 1783179043).
# Next.js's `next build` OVERWRITES BUILD_ID with its own value (like "mEMnsDOvBK1D2vjCsp5ZO").
# We must save the deploy API's BUILD_ID first so we can name the tarball correctly.
DEPLOY_BUILD_ID="${BUILD_ID:-}"
echo "[BUILD] Deploy API BUILD_ID (saved): $DEPLOY_BUILD_ID"

cd /home/z/my-project

# ── Read z-ai platform config and export as env vars ────────────────────────
if [ -f "/etc/.z-ai-config" ]; then
  echo "[BUILD] Loading z-ai platform config..."
  export ZAI_BASE_URL=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.baseUrl||'')")
  export ZAI_API_KEY=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.apiKey||'')")
  export ZAI_CHAT_ID=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.chatId||'')")
  export ZAI_USER_ID=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.userId||'')")
  export ZAI_TOKEN=$(node -e "const c=JSON.parse(require('fs').readFileSync('/etc/.z-ai-config','utf-8'));process.stdout.write(c.token||'')")
  echo "[BUILD] z-ai config loaded"
fi

# ── Clear Turbopack cache to prevent "sandbox is inactive" errors ──────────
echo "[BUILD] Clearing .next cache..."
rm -rf .next
echo "[BUILD] Cache cleared"

# ── Install dependencies ──────────────────────────────────────────────────────
echo "[BUILD] Installing dependencies..."
if command -v bun &>/dev/null; then
  echo "[BUILD] Using bun install..."
  bun install 2>&1
elif command -v npm &>/dev/null; then
  echo "[BUILD] Using npm install..."
  npm install --legacy-peer-deps 2>&1 || npm install 2>&1
else
  echo "[BUILD] ERROR: No package manager found!"
  exit 1
fi

# ── Build the Next.js app ─────────────────────────────────────────────────────
echo "[BUILD] Building Next.js app..."
if command -v bun &>/dev/null; then
  bun run build 2>&1
elif command -v npm &>/dev/null; then
  npm run build 2>&1
else
  echo "[BUILD] ERROR: No package manager found for build!"
  exit 1
fi

# ── Verify build output ───────────────────────────────────────────────────────
NEXTJS_BUILD_ID=$(cat .next/BUILD_ID 2>/dev/null || echo "unknown")
echo "[BUILD] Build successful! Next.js BUILD_ID: $NEXTJS_BUILD_ID"

if [ ! -d ".next" ] || [ ! -f ".next/BUILD_ID" ]; then
  echo "[BUILD] ERROR: Build output not found!"
  exit 1
fi

# ── Create deployment artifact tarball ─────────────────────────────────────────
# The deploy API expects the tarball at /tmp/build_fullstack_<DEPLOY_BUILD_ID>.tar.gz
# where DEPLOY_BUILD_ID is the timestamp the deploy API set in the BUILD_ID env var.

if [ -n "$DEPLOY_BUILD_ID" ]; then
  ARTIFACT_TIMESTAMP="$DEPLOY_BUILD_ID"
  echo "[BUILD] Using deploy API BUILD_ID for tarball name: $ARTIFACT_TIMESTAMP"
else
  ARTIFACT_TIMESTAMP=$(date +%s)
  echo "[BUILD] Using current timestamp for tarball name: $ARTIFACT_TIMESTAMP"
fi

MAIN_ARTIFACT="/tmp/build_fullstack_${ARTIFACT_TIMESTAMP}.tar.gz"
echo "[BUILD] Creating deployment artifact: $MAIN_ARTIFACT"

# Create a lean tarball - exclude heavy/unnecessary directories
tar czf "$MAIN_ARTIFACT" \
  --exclude='./node_modules' \
  --exclude='./.git' \
  --exclude='./upload' \
  --exclude='./download' \
  --exclude='./db' \
  --exclude='./skills' \
  --exclude='./tool-results' \
  --exclude='./worklog.md' \
  --exclude='./dev.log' \
  --exclude='./backend' \
  --exclude='./frontend' \
  --exclude='./scripts' \
  --exclude='./.env.example' \
  --exclude='./docker-compose.yml' \
  --exclude='./DEPLOYMENT.md' \
  --exclude='./README.md' \
  --exclude='./eslint.config.mjs' \
  --exclude='./bun.lock' \
  --exclude='./package-lock.json' \
  -C /home/z/my-project \
  . 2>&1

if [ -f "$MAIN_ARTIFACT" ]; then
  ARTIFACT_SIZE=$(stat -c%s "$MAIN_ARTIFACT" 2>/dev/null || echo "unknown")
  echo "[BUILD] Artifact created: $MAIN_ARTIFACT ($ARTIFACT_SIZE bytes)"
else
  echo "[BUILD] ERROR: Failed to create deployment artifact!"
  exit 1
fi

# Also create symlinks for timestamps around the current time as fallback
NOW_TS=$(date +%s)
for offset in $(seq -60 60); do
  TS=$((NOW_TS + offset))
  LINK_PATH="/tmp/build_fullstack_${TS}.tar.gz"
  if [ ! -f "$LINK_PATH" ] && [ "$LINK_PATH" != "$MAIN_ARTIFACT" ]; then
    ln -sf "$MAIN_ARTIFACT" "$LINK_PATH" 2>/dev/null || true
  fi
done
echo "[BUILD] Created timestamp symlinks for range $((NOW_TS - 60)) to $((NOW_TS + 60))"

echo "[BUILD] Build process completed successfully."
