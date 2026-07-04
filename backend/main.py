"""
Mentora AI - FastAPI Backend
Python backend with RAG, NLP, and Deep Learning for the AI Study Companion.

Architecture:
    Backend:  Python FastAPI + RAG (LangChain + ChromaDB) + NLP (spaCy) + DL (sentence-transformers)
    Frontend: Next.js 16 + TypeScript + Tailwind CSS + shadcn/ui
    AI:       DeepSeek V4 Pro via Nvidia NIM API
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from config import settings
from rag.pipeline import RAGPipeline
from dl.model_manager import DLModelManager

# Import API routers
from api.chat import router as chat_router
from api.summarize import router as summarize_router
from api.mcq import router as mcq_router
from api.mindmap import router as mindmap_router
from api.code_explain import router as code_explain_router
from api.url_fetch import router as url_fetch_router
from api.flashcards import router as flashcards_router
from api.study_planner import router as study_planner_router
from api.upload import router as upload_router
from api.progress import router as progress_router


# ─── Lifespan: Initialize models on startup ───
@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize DL models and RAG pipeline on startup."""
    print("=" * 60)
    print("  Mentora AI - Python Backend Starting...")
    print("=" * 60)

    # Pre-load DL model (sentence-transformers)
    print("[Startup] Loading Deep Learning models...")
    dl_manager = DLModelManager()
    try:
        model = dl_manager.embedding_model
        if model is not None:
            print(f"[Startup] Embedding model loaded: {settings.EMBEDDING_MODEL}")
        else:
            print("[Startup] DL model not available, using fallback embeddings")
    except Exception as e:
        print(f"[Startup] DL model loading failed: {e}")

    # Initialize RAG pipeline
    print("[Startup] Initializing RAG pipeline...")
    try:
        rag = RAGPipeline()
        stats = rag.get_stats()
        print(f"[Startup] RAG pipeline ready. Documents in store: {stats['total_documents']}")
    except Exception as e:
        print(f"[Startup] RAG pipeline initialization warning: {e}")

    # Show API key info
    from key_rotator import key_rotator
    num_keys = len([k for k in key_rotator.keys if k])
    print(f"[Startup] API keys loaded: {num_keys}")
    print(f"[Startup] Model: {settings.OPENAI_MODEL}")
    print(f"[Startup] Base URL: {settings.OPENAI_BASE_URL}")
    print("=" * 60)
    print("  Server ready at http://localhost:8000")
    print("=" * 60)

    yield

    # Cleanup
    print("[Shutdown] Cleaning up...")


# ─── Create FastAPI App ───
app = FastAPI(
    title="Mentora AI - Study Companion",
    description="Python backend with RAG, NLP, and Deep Learning",
    version="2.0.0",
    lifespan=lifespan,
)

# ─── CORS Middleware ───
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Register API Routes ───
app.include_router(chat_router, prefix="/api", tags=["Chat"])
app.include_router(summarize_router, prefix="/api", tags=["Summarize"])
app.include_router(mcq_router, prefix="/api", tags=["MCQ Quiz"])
app.include_router(mindmap_router, prefix="/api", tags=["Mind Map"])
app.include_router(code_explain_router, prefix="/api", tags=["Code Explainer"])
app.include_router(url_fetch_router, prefix="/api", tags=["URL Fetch"])
app.include_router(flashcards_router, prefix="/api", tags=["Flashcards"])
app.include_router(study_planner_router, prefix="/api", tags=["Study Planner"])
app.include_router(upload_router, prefix="/api", tags=["Document Upload"])
app.include_router(progress_router, prefix="/api", tags=["Progress"])


# ─── Health Check ───
@app.get("/")
async def root():
    return {
        "app": "Mentora AI",
        "version": "2.0.0",
        "backend": "Python FastAPI + RAG + NLP + Deep Learning",
        "features": [
            "Chat (RAG-enhanced)",
            "Summarize (NLP extractive + abstractive)",
            "MCQ Quiz (NLP concept extraction)",
            "Mind Map (DL concept clustering)",
            "Code Explainer",
            "URL Fetch (NLP keyword extraction)",
            "Flashcards (DL difficulty assessment)",
            "Study Planner (NLP topic extraction + DL clustering)",
        ],
        "tech_stack": {
            "backend": "Python, FastAPI, LangChain, ChromaDB, spaCy, sentence-transformers",
            "ai": "DeepSeek V4 Pro via Nvidia NIM API",
            "rag": "LangChain + ChromaDB + sentence-transformers embeddings",
            "nlp": "spaCy (NER, POS, dependency parsing)",
            "deep_learning": "sentence-transformers (semantic embeddings)",
        },
    }


@app.get("/health")
async def health():
    return {"status": "healthy", "version": "2.0.0"}
