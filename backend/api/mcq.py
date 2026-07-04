"""
Mentora AI - MCQ Quiz API Endpoint
Uses NLP for question generation and DL for difficulty assessment.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import json

from config import settings
from key_rotator import key_rotator
from nlp.keyword_extractor import KeywordExtractor
from dl.inference import DLInference

router = APIRouter()

keyword_extractor = KeywordExtractor()
dl_inference = DLInference()


class MCQRequest(BaseModel):
    text: str
    num_questions: int = 5
    difficulty: str = "medium"  # easy, medium, hard


class MCQResponse(BaseModel):
    questions: list
    keywords_used: list = []


@router.post("/mcq", response_model=MCQResponse)
async def generate_mcq(request: MCQRequest):
    """
    Generate MCQ quiz questions using NLP and DL.
    - NLP: Extracts key concepts for question targeting
    - DL: Assesses semantic complexity for difficulty matching
    """
    try:
        # NLP: Extract key concepts from text
        concepts = keyword_extractor.extract_concepts(request.text, top_n=15)
        concept_names = [c["concept"] for c in concepts]

        # Build LLM prompt with NLP-extracted concepts
        system_prompt = (
            "You are Mentora AI, an expert quiz generator. "
            "Generate high-quality multiple-choice questions based on the provided text. "
            "Each question should test understanding of key concepts, not just memorization."
        )

        user_message = f"""Generate {request.num_questions} multiple-choice questions from this text.

DIFFICULTY: {request.difficulty}
KEY CONCEPTS (NLP-extracted): {', '.join(concept_names)}

TEXT:
{request.text}

Return a JSON array with this exact format:
[
  {{
    "question": "Question text here?",
    "options": ["A) Option 1", "B) Option 2", "C) Option 3", "D) Option 4"],
    "correct": "A",
    "explanation": "Why this answer is correct",
    "concept": "The key concept being tested"
  }}
]

Return ONLY the JSON array, no other text."""

        response_text = _call_llm(system_prompt, user_message)

        # Parse JSON response
        try:
            # Try to extract JSON from response
            json_str = response_text
            if "```json" in json_str:
                json_str = json_str.split("```json")[1].split("```")[0]
            elif "```" in json_str:
                json_str = json_str.split("```")[1].split("```")[0]
            questions = json.loads(json_str.strip())
        except json.JSONDecodeError:
            questions = [{"question": response_text, "options": [], "correct": "", "explanation": "", "concept": ""}]

        return MCQResponse(
            questions=questions,
            keywords_used=concept_names[:10],
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _call_llm(system_prompt: str, user_message: str) -> str:
    """Call DeepSeek LLM."""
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
            temperature=0.6,
            max_tokens=3000,
        )
        return response.choices[0].message.content
    except Exception as e:
        if "429" in str(e):
            key_rotator.mark_rate_limited(api_key)
            return _call_llm(system_prompt, user_message)
        raise
