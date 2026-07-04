"""
Mentora AI - Study Planner API Endpoint
Uses NLP for topic extraction and AI for schedule generation.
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


class StudyPlannerRequest(BaseModel):
    topics: str
    days: int = 7
    hours_per_day: float = 2.0
    difficulty: str = "medium"
    learning_style: str = "balanced"  # visual, reading, practice, balanced


class StudyPlannerResponse(BaseModel):
    plan: dict
    concepts_identified: list = []


@router.post("/study-planner", response_model=StudyPlannerResponse)
async def generate_study_plan(request: StudyPlannerRequest):
    """
    Generate a study plan using NLP topic extraction and DL concept clustering.
    - NLP: Extracts topics and subtopics
    - DL: Clusters related topics for efficient study sessions
    """
    try:
        # NLP: Extract concepts from topics
        concepts = keyword_extractor.extract_concepts(request.topics, top_n=20)
        concept_names = [c["concept"] for c in concepts]

        # DL: Cluster related concepts
        try:
            clusters = dl_inference.cluster_concepts(concept_names, threshold=0.6)
        except Exception:
            clusters = [[c] for c in concept_names]

        system_prompt = (
            "You are Mentora AI, an expert study planner. "
            "Create personalized study schedules that optimize learning using "
            "spaced repetition, active recall, and interleaving techniques."
        )

        user_message = f"""Create a {request.days}-day study plan.

TOPICS: {request.topics}
HOURS PER DAY: {request.hours_per_day}
DIFFICULTY: {request.difficulty}
LEARNING STYLE: {request.learning_style}
NLP-EXTRACTED CONCEPTS: {', '.join(concept_names)}
DL-CLUSTERED TOPIC GROUPS: {json.dumps(clusters)}

Return a JSON object with this format:
{{
  "title": "Study Plan Title",
  "total_days": {request.days},
  "daily_hours": {request.hours_per_day},
  "schedule": [
    {{
      "day": 1,
      "topic": "Topic for day 1",
      "activities": [
        {{"time": "30 min", "activity": "Read chapter on X", "type": "reading"}},
        {{"time": "30 min", "activity": "Practice problems on Y", "type": "practice"}},
        {{"time": "30 min", "activity": "Review flashcards", "type": "review"}}
      ],
      "goals": ["Goal 1", "Goal 2"],
      "key_concepts": ["concept1", "concept2"]
    }}
  ],
  "tips": ["Study tip 1", "Study tip 2"]
}}

Return ONLY the JSON object, no other text."""

        response_text = _call_llm(system_prompt, user_message)

        try:
            json_str = response_text
            if "```json" in json_str:
                json_str = json_str.split("```json")[1].split("```")[0]
            elif "```" in json_str:
                json_str = json_str.split("```")[1].split("```")[0]
            plan = json.loads(json_str.strip())
        except json.JSONDecodeError:
            plan = {"title": "Study Plan", "schedule": [], "error": "Failed to parse plan"}

        return StudyPlannerResponse(
            plan=plan,
            concepts_identified=concept_names[:15],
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
            max_tokens=4000,
        )
        return response.choices[0].message.content
    except Exception as e:
        if "429" in str(e):
            key_rotator.mark_rate_limited(api_key)
            return _call_llm(system_prompt, user_message)
        raise
