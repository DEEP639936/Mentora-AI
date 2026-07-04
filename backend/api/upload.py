"""
Mentora AI - Document Upload API Endpoint
Handles file uploads for RAG pipeline ingestion.
"""

import os
import shutil
from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel
from typing import Optional

from config import settings
from rag.pipeline import RAGPipeline

router = APIRouter()

rag_pipeline = RAGPipeline()


class UploadResponse(BaseModel):
    status: str
    filename: str
    chunks_created: int
    total_characters: int
    message: str


@router.post("/upload", response_model=UploadResponse)
async def upload_document(file: UploadFile = File(...)):
    """
    Upload a document for RAG pipeline processing.
    Supports PDF, TXT, and Markdown files.
    Ingested documents are chunked, embedded (Deep Learning),
    and stored in ChromaDB vector store for semantic retrieval.
    """
    try:
        # Validate file type
        ext = os.path.splitext(file.filename)[1].lower()
        supported = {".pdf", ".txt", ".md", ".markdown"}
        if ext not in supported:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported file type: {ext}. Supported: {supported}"
            )

        # Save uploaded file
        upload_dir = settings.UPLOAD_DIR
        os.makedirs(upload_dir, exist_ok=True)
        file_path = os.path.join(upload_dir, file.filename)

        with open(file_path, "wb") as f:
            shutil.copyfileobj(file.file, f)

        # RAG: Ingest into vector store
        result = rag_pipeline.ingest_file(file_path)

        return UploadResponse(
            status="success",
            filename=file.filename,
            chunks_created=result["chunks_created"],
            total_characters=result["total_characters"],
            message=f"Document '{file.filename}' ingested with {result['chunks_created']} chunks.",
        )

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
