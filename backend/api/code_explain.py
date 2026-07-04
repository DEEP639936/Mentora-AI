"""
Mentora AI - Code Explainer API Endpoint
Uses NLP for code analysis and AI for explanation generation.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import json

from config import settings
from key_rotator import key_rotator
from nlp.keyword_extractor import KeywordExtractor

router = APIRouter()

keyword_extractor = KeywordExtractor()


class CodeExplainRequest(BaseModel):
    code: str
    language: str = "auto"
    detail_level: str = "detailed"  # brief, detailed, step-by-step


class CodeExplainResponse(BaseModel):
    explanation: str
    language_detected: str = ""
    key_concepts: list = []


@router.post("/code-explain", response_model=CodeExplainResponse)
async def explain_code(request: CodeExplainRequest):
    """
    Explain code using NLP analysis and AI generation.
    Detects language, extracts key concepts, and generates explanations.
    """
    try:
        # NLP: Extract keywords from code
        keywords = keyword_extractor.extract_keywords(request.code, top_n=8)
        key_concepts = [k["keyword"] for k in keywords]

        # Build prompt
        system_prompt = (
            "You are Mentora AI, an expert programming tutor. "
            "Explain code clearly so students can understand it. "
            "Use analogies and real-world examples when helpful."
        )

        detail_instruction = {
            "brief": "Provide a brief 2-3 sentence overview of what this code does.",
            "detailed": "Provide a detailed explanation covering purpose, key logic, and important functions.",
            "step-by-step": "Provide a step-by-step walkthrough of the code execution, line by line.",
        }

        user_message = f"""Explain this code:

LANGUAGE: {request.language}
KEY TERMS DETECTED (NLP): {', '.join(key_concepts)}

```{request.language}
{request.code}
```

{detail_instruction.get(request.detail_level, detail_instruction["detailed"])}
Also identify the programming language and list the key programming concepts used."""

        response_text = _call_llm(system_prompt, user_message)

        return CodeExplainResponse(
            explanation=response_text,
            language_detected=request.language,
            key_concepts=key_concepts,
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _call_llm(system_prompt: str, user_message: str) -> str:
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
            temperature=0.5,
            max_tokens=2500,
        )
        return response.choices[0].message.content
    except Exception as e:
        if "429" in str(e):
            key_rotator.mark_rate_limited(api_key)
            return _call_llm(system_prompt, user_message)
        raise
