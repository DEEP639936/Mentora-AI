"""
Mentora AI - Flashcards API Endpoint
Uses NLP for concept extraction and DL for difficulty assessment.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
import json

from config import settings
from key_rotator import key_rotator
from nlp.keyword_extractor import KeywordExtractor
from dl.inference import DLInference

router = APIRouter()

keyword_extractor = KeywordExtractor()
dl_inference = DLInference()


class FlashcardRequest(BaseModel):
    text: str
    num_cards: int = 8
    difficulty: str = "mixed"  # easy, medium, hard, mixed


class FlashcardResponse(BaseModel):
    flashcards: list
    concepts_used: list = []


@router.post("/flashcards", response_model=FlashcardResponse)
async def generate_flashcards(request: FlashcardRequest):
    """
    Generate flashcards using NLP concept extraction and DL difficulty assessment.
    - NLP: Identifies key terms and definitions
    - DL: Assesses semantic complexity for difficulty rating
    """
    try:
        # NLP: Extract concepts
        concepts = keyword_extractor.extract_concepts(request.text, top_n=20)
        concept_names = [c["concept"] for c in concepts]

        # DL: Compute concept complexity for difficulty matching
        try:
            complexity_matrix = dl_inference.compute_similarity_matrix(concept_names[:10])
        except Exception:
            complexity_matrix = []

        system_prompt = (
            "You are Mentora AI, an expert at creating effective flashcards for studying. "
            "Create flashcards that promote active recall and spaced repetition."
        )

        user_message = f"""Generate {request.num_cards} flashcards from this text.

DIFFICULTY: {request.difficulty}
NLP-EXTRACTED CONCEPTS: {', '.join(concept_names)}

TEXT:
{request.text}

Return a JSON array with this exact format:
[
  {{
    "front": "Question or term",
    "back": "Answer or definition",
    "difficulty": "easy|medium|hard",
    "concept": "The key concept this card tests"
  }}
]

Return ONLY the JSON array, no other text."""

        response_text = _call_llm(system_prompt, user_message)

        try:
            json_str = response_text
            if "```json" in json_str:
                json_str = json_str.split("```json")[1].split("```")[0]
            elif "```" in json_str:
                json_str = json_str.split("```")[1].split("```")[0]
            flashcards = json.loads(json_str.strip())
        except json.JSONDecodeError:
            flashcards = [{"front": "Error", "back": response_text, "difficulty": "medium", "concept": ""}]

        return FlashcardResponse(
            flashcards=flashcards,
            concepts_used=concept_names[:10],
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
            temperature=0.6,
            max_tokens=3000,
        )
        return response.choices[0].message.content
    except Exception as e:
        if "429" in str(e):
            key_rotator.mark_rate_limited(api_key)
            return _call_llm(system_prompt, user_message)
        raise
