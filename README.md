# Mentora AI - AI-Powered Study Companion

**Frontend:** Next.js 16, TypeScript, Tailwind CSS 4, shadcn/ui, Framer Motion, Zustand  
**Backend:** Python, FastAPI, Deep Learning, RAG, NLP, LangChain, ChromaDB, spaCy, sentence-transformers  
**AI:** DeepSeek V4 Pro via Nvidia NIM API

## Features

| Feature | Technology | Description |
|---------|-----------|-------------|
| **Chat** | RAG Pipeline | Context-aware Q&A with document retrieval |
| **Summarize** | NLP (spaCy) | Extractive + abstractive summarization |
| **MCQ Quiz** | NLP + DL | Concept extraction with difficulty assessment |
| **Mind Map** | DL Clustering | Semantic concept clustering & relationship mapping |
| **Code Explainer** | NLP Analysis | Keyword extraction + AI explanation |
| **URL Fetch** | NLP | Web content extraction with keyword analysis |
| **Flashcards** | DL Similarity | Spaced repetition with semantic difficulty rating |
| **Study Planner** | NLP + DL | Topic extraction with concept-based scheduling |
| **Document Upload** | RAG + DL Embeddings | PDF/TXT/MD ingestion with vector storage |

## Architecture

```
┌─────────────────────┐     ┌──────────────────────────────────┐
│   Next.js Frontend  │────▶│   Python FastAPI Backend          │
│   (Port 3000)       │     │   (Port 8000)                     │
│                     │     │                                   │
│  • React UI         │     │  ┌─────────────────────────────┐ │
│  • Tailwind CSS     │     │  │ RAG Pipeline                │ │
│  • shadcn/ui        │     │  │  • LangChain Chunking       │ │
│  • Framer Motion    │     │  │  • ChromaDB Vector Store    │ │
│  • Zustand Store    │     │  │  • DL Embeddings            │ │
│                     │     │  └─────────────────────────────┘ │
│                     │     │  ┌─────────────────────────────┐ │
│                     │     │  │ NLP Module (spaCy)          │ │
│                     │     │  │  • NER / POS Tagging        │ │
│                     │     │  │  • Keyword Extraction       │ │
│                     │     │  │  • Readability Analysis     │ │
│                     │     │  └─────────────────────────────┘ │
│                     │     │  ┌─────────────────────────────┐ │
│                     │     │  │ Deep Learning Module        │ │
│                     │     │  │  • sentence-transformers    │ │
│                     │     │  │  • Semantic Similarity      │ │
│                     │     │  │  • Concept Clustering       │ │
│                     │     │  └─────────────────────────────┘ │
│                     │     │  ┌─────────────────────────────┐ │
│                     │     │  │ LLM (DeepSeek V4 Pro)      │ │
│                     │     │  │  • Nvidia NIM API           │ │
│                     │     │  │  • Multi-key Rotation       │ │
│                     │     │  └─────────────────────────────┘ │
└─────────────────────┘     └──────────────────────────────────┘
```

## Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/mentora-ai.git
cd mentora-ai

# Set your API key
cp backend/.env.example backend/.env
# Edit backend/.env and add your OPENAI_API_KEY

# Start both services
docker-compose up --build
```

Open http://localhost:3000

### Option 2: Manual Setup

**Backend (Python):**
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
cp .env.example .env
# Edit .env and add your API key
uvicorn main:app --reload --port 8000
```

**Frontend (Next.js):**
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:3000

## Environment Variables

### Backend (`.env`)
| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | Nvidia API key(s), comma-separated for rotation | Required |
| `OPENAI_BASE_URL` | API endpoint (`nvidia://`, `groq://`, `openai://`) | `nvidia://` |
| `OPENAI_MODEL` | Model to use | `deepseek-ai/deepseek-v4-pro` |
| `EMBEDDING_MODEL` | Sentence-transformers model | `all-MiniLM-L6-v2` |
| `CHROMA_PERSIST_DIR` | ChromaDB storage path | `./data/chroma_db` |
| `SPACY_MODEL` | spaCy NLP model | `en_core_web_sm` |

### Frontend (`.env`)
| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Python backend API URL | `http://localhost:8000/api` |
| `BACKEND_URL` | Backend URL for server-side proxy | `http://localhost:8000` |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat` | RAG-enhanced chat |
| POST | `/api/summarize` | NLP summarization |
| POST | `/api/mcq` | MCQ quiz generation |
| POST | `/api/mindmap` | Mind map generation |
| POST | `/api/code-explain` | Code explanation |
| POST | `/api/fetch-url` | URL content extraction |
| POST | `/api/flashcards` | Flashcard generation |
| POST | `/api/study-planner` | Study plan generation |
| POST | `/api/upload` | Document upload for RAG |
| GET | `/api/progress` | Learning progress stats |
| GET | `/health` | Health check |
