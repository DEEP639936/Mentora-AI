#!/bin/bash
# Custom dev script for space-z.ai platform
# The platform's /start.sh will execute this during boot
# Starts both Python FastAPI backend and Next.js frontend

echo "[DEV] Starting Mentora AI..."

cd /home/z/my-project

# Kill any existing processes on ports 3000 and 8000
for PORT in 3000 8000; do
  if command -v lsof &>/dev/null; then
    EXISTING_PID=$(lsof -ti:$PORT 2>/dev/null || true)
    if [ -n "$EXISTING_PID" ]; then
      echo "[DEV] Killing existing process on port $PORT (PID: $EXISTING_PID)..."
      kill -9 $EXISTING_PID 2>/dev/null || true
      sleep 1
    fi
  elif command -v fuser &>/dev/null; then
    fuser -k $PORT/tcp 2>/dev/null || true
    sleep 1
  fi
done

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

# ── Start Python Backend (FastAPI + RAG + NLP + DL) ────────────────────────
# The Python backend provides RAG, NLP, and Deep Learning features
# If it's not available, the Next.js frontend falls back to direct AI calls
PYTHON_STARTED=false
if [ -d "backend" ] && [ -f "backend/main.py" ]; then
  echo "[DEV] Setting up Python backend (FastAPI + RAG + NLP + DL)..."

  # Set up Python venv if needed
  if [ ! -d "backend/.venv" ]; then
    echo "[DEV] Creating Python virtual environment..."
    python3 -m venv backend/.venv 2>/dev/null || python -m venv backend/.venv 2>/dev/null || true
  fi

  # Activate venv and install dependencies
  if [ -f "backend/.venv/bin/activate" ]; then
    source backend/.venv/bin/activate
    echo "[DEV] Installing Python dependencies..."
    pip install -q -r backend/requirements.txt 2>/dev/null || pip install -r backend/requirements.txt 2>/dev/null || true

    # Download spaCy NLP model if needed
    python -c "import spacy; spacy.load('en_core_web_sm')" 2>/dev/null || {
      echo "[DEV] Downloading spaCy NLP model..."
      python -m spacy download en_core_web_sm --quiet 2>/dev/null || true
    }

    # Create data directories
    mkdir -p backend/data/uploads backend/data/chroma_db

    # Copy env if needed
    if [ ! -f "backend/.env" ] && [ -f ".env" ]; then
      cp .env backend/.env 2>/dev/null || true
    fi

    # Start Python backend in background
    echo "[DEV] Starting Python backend on port 8000..."
    echo "[DEV]   RAG: LangChain + ChromaDB"
    echo "[DEV]   NLP: spaCy (NER, POS, dependency parsing)"
    echo "[DEV]   DL:  sentence-transformers (semantic embeddings)"
    python -m uvicorn main:app --host 0.0.0.0 --port 8000 &
    PYTHON_PID=$!
    PYTHON_STARTED=true

    # Wait for Python backend to be ready
    for i in $(seq 1 20); do
      if curl -s http://localhost:8000/health > /dev/null 2>&1; then
        echo "[DEV] ✅ Python backend ready after ${i}s"
        break
      fi
      sleep 1
    done
  else
    echo "[DEV] WARNING: Python venv activation failed, skipping backend"
  fi
else
  echo "[DEV] Python backend not found, using Next.js direct AI only"
fi

# Export Python backend URL for Next.js
export PYTHON_BACKEND_URL="${PYTHON_BACKEND_URL:-http://localhost:8000}"

# ── Install Node.js dependencies ────────────────────────────────────────────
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

# ── Build the Next.js app for production ────────────────────────────────────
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

# ── Start the production server on port 3000 ────────────────────────────────
echo "[DEV] Starting Next.js production server on port 3000..."
echo "[DEV] ================================================"
echo "[DEV]   Mentora AI is running!"
echo "[DEV]   Frontend:  http://localhost:3000"
echo "[DEV]   Backend:   http://localhost:8000"
echo "[DEV]   API Docs:  http://localhost:8000/docs"
echo "[DEV] ================================================"
exec npx next start -p 3000 -H 0.0.0.0
