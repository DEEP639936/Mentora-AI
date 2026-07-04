"""
Mentora AI - Chat API Endpoint
RAG-enhanced chat with NLP preprocessing and DL semantic retrieval.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

from config import settings
from key_rotator import key_rotator
from rag.pipeline import RAGPipeline
from nlp.keyword_extractor import KeywordExtractor

router = APIRouter()

# Initialize modules
rag_pipeline = RAGPipeline()
keyword_extractor = KeywordExtractor()


class ChatRequest(BaseModel):
    message: str
    use_rag: bool = False
    document_context: Optional[str] = None


class ChatResponse(BaseModel):
    response: str
    sources: list = []
    keywords_detected: list = []


@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    """
    Chat endpoint with optional RAG enhancement.
    Uses NLP for keyword detection and DL for semantic retrieval.
    """
    try:
        # NLP: Extract keywords from user message
        keywords = keyword_extractor.extract_keywords(request.message, top_n=5)
        keyword_list = [k["keyword"] for k in keywords]

        if request.use_rag and request.document_context:
            # RAG Pipeline: Ingest context → Retrieve → Generate
            rag_pipeline.ingest_text(request.document_context, source_name="chat_context")
            result = rag_pipeline.query(
                question=request.message,
                system_prompt=(
                    "You are Mentora AI, an intelligent study assistant. "
                    "Answer the student's question based on their study materials. "
                    "Be clear, encouraging, and provide examples when possible."
                ),
            )
            return ChatResponse(
                response=result["answer"],
                sources=result["sources"],
                keywords_detected=keyword_list,
            )

        # Standard chat without RAG
        response_text = _call_llm(
            system_prompt=(
                "You are Mentora AI, an intelligent study assistant. "
                "Help students learn effectively. Be clear, encouraging, and thorough. "
                "Provide examples and step-by-step explanations when helpful."
            ),
            user_message=request.message,
        )

        return ChatResponse(
            response=response_text,
            sources=[],
            keywords_detected=keyword_list,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _call_llm(system_prompt: str, user_message: str) -> str:
    """Call DeepSeek LLM via OpenAI-compatible API."""
    from openai import OpenAI

    api_key = key_rotator.get_key()
    base_url = settings.OPENAI_BASE_URL
    if base_url.startswith("nvidia://"):
        base_url = "https://integrate.api.nvidia.com/v1"
    elif base_url.startswith("groq://"):
        base_url = "https://api.groq.com/openai/v1"
    elif base_url.startswith("openai://"):
        base_url = "https://api.openai.com/v1"

    client = OpenAI(api_key=api_key, base_url=base_url)
    try:
        response = client.chat.completions.create(
            model=settings.OPENAI_MODEL,
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_message},
            ],
            temperature=0.7,
            max_tokens=2000,
        )
        return response.choices[0].message.content
    except Exception as e:
        if "429" in str(e):
            key_rotator.mark_rate_limited(api_key)
            return _call_llm(system_prompt, user_message)
        raise
