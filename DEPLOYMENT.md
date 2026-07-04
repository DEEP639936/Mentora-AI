# Mentora AI - Deployment Guide

## Deployment Options

### 1. Docker Deployment (Recommended)

```bash
# Build and start
docker-compose up -d --build

# View logs
docker-compose logs -f

# Stop
docker-compose down
```

### 2. Railway + Vercel (Cloud)

#### Backend on Railway

1. Push code to GitHub
2. Go to [railway.app](https://railway.app) → New Project → Deploy from GitHub
3. Select the `backend` folder as root
4. Add environment variables:
   - `OPENAI_API_KEY` = `nvapi-your-key-here`
   - `OPENAI_BASE_URL` = `nvidia://`
   - `OPENAI_MODEL` = `deepseek-ai/deepseek-v4-pro`
5. Railway will auto-detect the Dockerfile and deploy

#### Frontend on Vercel

1. Go to [vercel.com](https://vercel.com) → Import Project
2. Select your GitHub repo, set root directory to `frontend`
3. Add environment variables:
   - `NEXT_PUBLIC_API_URL` = `https://your-railway-app.up.railway.app/api`
   - `BACKEND_URL` = `https://your-railway-app.up.railway.app`
4. Deploy

### 3. Render (Backend) + Vercel (Frontend)

#### Backend on Render

1. Go to [render.com](https://render.com) → New Web Service
2. Connect GitHub repo, set root directory to `backend`
3. Build Command: `pip install -r requirements.txt && python -m spacy download en_core_web_sm`
4. Start Command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables (same as above)

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 16 + TypeScript | React web application |
| **Backend** | Python + FastAPI | REST API server |
| **RAG** | LangChain + ChromaDB | Document retrieval pipeline |
| **NLP** | spaCy | Named entity recognition, POS tagging, keyword extraction |
| **Deep Learning** | sentence-transformers | Semantic embeddings, similarity, clustering |
| **AI Model** | DeepSeek V4 Pro | LLM for generation |
| **Vector DB** | ChromaDB | Semantic search storage |
