#!/bin/bash
# ─────────────────────────────────────────────────────────────────────────────
# Mentora AI — Local Development Runner
# Starts BOTH the Python FastAPI backend AND the Next.js frontend together.
#
# Usage:
#   bash run-local.sh          # Start both servers
#   bash run-local.sh --build  # Build frontend first, then start
# ─────────────────────────────────────────────────────────────────────────────

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"
PYTHON_VENV="$BACKEND_DIR/.venv"

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo ""
echo "======================================================"
echo -e "  ${BLUE}Mentora AI${NC} — Full Stack Launcher"
echo "  Frontend: Next.js 16  |  Backend: Python FastAPI"
echo "  RAG + NLP + Deep Learning"
echo "======================================================"
echo ""

# ─── Load .env file ────────────────────────────────────────────────────────
if [ -f "$PROJECT_DIR/.env" ]; then
  echo -e "${GREEN}[ENV]${NC} Loading .env file..."
  set -a
  source "$PROJECT_DIR/.env"
  set +a
elif [ -f "$BACKEND_DIR/.env" ]; then
  echo -e "${GREEN}[ENV]${NC} Loading backend/.env file..."
  set -a
  source "$BACKEND_DIR/.env"
  set +a
fi

# Export PYTHON_BACKEND_URL so Next.js can find the Python backend
export PYTHON_BACKEND_URL="${PYTHON_BACKEND_URL:-http://localhost:8000}"

# ─── Setup Python Virtual Environment ──────────────────────────────────────
echo -e "${BLUE}[Python]${NC} Setting up Python backend..."

if [ ! -d "$PYTHON_VENV" ]; then
  echo -e "${YELLOW}[Python]${NC} Creating virtual environment..."
  python3 -m venv "$PYTHON_VENV" || python -m venv "$PYTHON_VENV"
fi

# Activate venv
source "$PYTHON_VENV/bin/activate"

# Install Python dependencies
echo -e "${BLUE}[Python]${NC} Installing Python dependencies..."
pip install -r "$BACKEND_DIR/requirements.txt" --quiet 2>/dev/null || \
  pip install -r "$BACKEND_DIR/requirements.txt"

# Download spaCy NLP model if not present
echo -e "${BLUE}[NLP]${NC} Checking spaCy model..."
python -c "import spacy; spacy.load('en_core_web_sm')" 2>/dev/null || {
  echo -e "${YELLOW}[NLP]${NC} Downloading spaCy English model (en_core_web_sm)..."
  python -m spacy download en_core_web_sm --quiet 2>/dev/null || \
    python -m spacy download en_core_web_sm
}

# Create data directories
mkdir -p "$BACKEND_DIR/data/uploads" "$BACKEND_DIR/data/chroma_db"

# ─── Start Python Backend ──────────────────────────────────────────────────
echo -e "${GREEN}[Backend]${NC} Starting Python FastAPI backend on port 8000..."
echo -e "         RAG: LangChain + ChromaDB"
echo -e "         NLP: spaCy (NER, POS, dependency parsing)"
echo -e "         DL:  sentence-transformers (semantic embeddings)"
echo ""

cd "$BACKEND_DIR"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
PYTHON_PID=$!
cd "$PROJECT_DIR"

# Wait for Python backend to start
echo -e "${YELLOW}[Backend]${NC} Waiting for Python backend to be ready..."
for i in $(seq 1 15); do
  if curl -s http://localhost:8000/health > /dev/null 2>&1; then
    echo -e "${GREEN}[Backend]${NC} ✅ Python backend is ready!"
    break
  fi
  sleep 1
done

# ─── Start Next.js Frontend ────────────────────────────────────────────────
echo ""
echo -e "${GREEN}[Frontend]${NC} Starting Next.js frontend on port 3000..."

# Install Node.js dependencies if needed
if [ ! -d "$PROJECT_DIR/node_modules" ]; then
  echo -e "${YELLOW}[Frontend]${NC} Installing Node.js dependencies..."
  cd "$PROJECT_DIR"
  npm install --legacy-peer-deps 2>/dev/null || npm install
fi

cd "$PROJECT_DIR"

if [ "$1" = "--build" ]; then
  echo -e "${BLUE}[Frontend]${NC} Building Next.js app..."
  npm run build 2>/dev/null || echo -e "${YELLOW}[Frontend]${NC} Build had warnings, continuing..."
  echo -e "${GREEN}[Frontend]${NC} Starting production server..."
  npx next start -p 3000 -H 0.0.0.0 &
else
  echo -e "${GREEN}[Frontend]${NC} Starting development server..."
  npm run dev &
fi

NEXT_PID=$!

# ─── Cleanup on Exit ───────────────────────────────────────────────────────
cleanup() {
  echo ""
  echo -e "${RED}[Shutdown]${NC} Stopping servers..."
  kill $PYTHON_PID 2>/dev/null || true
  kill $NEXT_PID 2>/dev/null || true
  echo -e "${GREEN}[Shutdown]${NC} All servers stopped. Goodbye!"
  exit 0
}

trap cleanup SIGINT SIGTERM

echo ""
echo "======================================================"
echo -e "  ${GREEN}✅ Mentora AI is running!${NC}"
echo ""
echo "  🌐 Frontend:  http://localhost:3000"
echo "  🐍 Backend:   http://localhost:8000"
echo "  📚 API Docs:  http://localhost:8000/docs"
echo ""
echo "  Tech Stack:"
echo "    Frontend: Next.js 16 + React 19 + Tailwind CSS"
echo "    Backend:  Python + FastAPI"
echo "    RAG:      LangChain + ChromaDB"
echo "    NLP:      spaCy (NER, POS, dependency parsing)"
echo "    DL:       sentence-transformers (semantic embeddings)"
echo "    AI:       DeepSeek V4 Pro via Nvidia NIM API"
echo ""
echo "  Press Ctrl+C to stop all servers"
echo "======================================================"
echo ""

# Wait for either process to exit
wait
