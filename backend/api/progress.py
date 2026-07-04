"""
Mentora AI - Progress API Endpoint
Tracks learning progress and statistics.
"""

from fastapi import APIRouter
from pydantic import BaseModel
from typing import Optional

from rag.pipeline import RAGPipeline
from dl.model_manager import DLModelManager

router = APIRouter()

rag_pipeline = RAGPipeline()
dl_manager = DLModelManager()


class ProgressResponse(BaseModel):
    documents_ingested: int
    vector_store_stats: dict
    dl_models: dict
    features_used: dict


@router.get("/progress", response_model=ProgressResponse)
async def get_progress():
    """Get learning progress and system statistics."""
    try:
        stats = rag_pipeline.get_stats()
        model_info = dl_manager.get_model_info()

        return ProgressResponse(
            documents_ingested=stats["total_documents"],
            vector_store_stats=stats,
            dl_models=model_info,
            features_used={
                "chat": True,
                "summarize": True,
                "mcq": True,
                "mindmap": True,
                "code_explain": True,
                "url_fetch": True,
                "flashcards": True,
                "study_planner": True,
                "rag_pipeline": True,
                "nlp_processing": True,
                "dl_embeddings": True,
            },
        )
    except Exception as e:
        return ProgressResponse(
            documents_ingested=0,
            vector_store_stats={},
            dl_models={},
            features_used={},
        )
