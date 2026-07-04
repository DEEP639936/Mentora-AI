"""
Mentora AI - Summarize API Endpoint
Uses NLP (extractive + abstractive summarization) and RAG for context-aware summaries.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from nlp.summarizer import NLPSummarizer
from nlp.text_analyzer import TextAnalyzer
from nlp.keyword_extractor import KeywordExtractor
from rag.pipeline import RAGPipeline

router = APIRouter()

summarizer = NLPSummarizer()
text_analyzer = TextAnalyzer()
keyword_extractor = KeywordExtractor()
rag_pipeline = RAGPipeline()


class SummarizeRequest(BaseModel):
    text: str
    style: str = "bullet_points"  # bullet_points, paragraph, study_notes, cornell
    use_rag: bool = False


class SummarizeResponse(BaseModel):
    summary: str
    keywords: list = []
    analysis: Optional[dict] = None


@router.post("/summarize", response_model=SummarizeResponse)
async def summarize(request: SummarizeRequest):
    """
    Summarize text using NLP techniques.
    Combines extractive (spaCy) and abstractive (DeepSeek) summarization.
    """
    try:
        # NLP: Extract keywords
        keywords = keyword_extractor.extract_keywords(request.text, top_n=10)

        # NLP: Analyze text readability and structure
        analysis = text_analyzer.analyze(request.text)

        # Get RAG context if enabled
        context_docs = None
        if request.use_rag:
            rag_pipeline.ingest_text(request.text, source_name="summarize_input")
            retrieval = rag_pipeline.vectorstore.similarity_search(request.text, top_k=3)
            context_docs = retrieval

        # NLP: Abstractive summarization using LLM
        summary = summarizer.abstractive_summary(
            text=request.text,
            style=request.style,
            context_docs=context_docs,
        )

        return SummarizeResponse(
            summary=summary,
            keywords=[k["keyword"] for k in keywords],
            analysis=analysis,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
