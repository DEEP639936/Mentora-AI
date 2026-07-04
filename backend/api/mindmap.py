"""
Mentora AI - Mind Map API Endpoint
Uses NLP for concept extraction and DL for relationship mapping.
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


class MindmapRequest(BaseModel):
    text: str
    max_nodes: int = 15


class MindmapResponse(BaseModel):
    mindmap: dict
    concepts_extracted: list = []


@router.post("/mindmap", response_model=MindmapResponse)
async def generate_mindmap(request: MindmapRequest):
    """
    Generate a mind map using NLP concept extraction and DL clustering.
    - NLP: Extracts key concepts and named entities
    - DL: Clusters related concepts using semantic similarity
    """
    try:
        # NLP: Extract concepts
        concepts = keyword_extractor.extract_concepts(request.text, top_n=request.max_nodes)
        concept_names = [c["concept"] for c in concepts]

        # DL: Cluster related concepts
        try:
            clusters = dl_inference.cluster_concepts(concept_names, threshold=0.6)
        except Exception:
            clusters = [[c] for c in concept_names]

        # Build mind map using LLM with NLP+DL insights
        system_prompt = (
            "You are Mentora AI, an expert at creating visual mind maps. "
            "Create a hierarchical mind map structure from the given text."
        )

        user_message = f"""Create a mind map from this text.

NLP-EXTRACTED CONCEPTS: {', '.join(concept_names)}
DL-CLUSTERED GROUPS: {json.dumps(clusters)}

TEXT:
{request.text}

Return a JSON object with this exact format:
{{
  "topic": "Central topic",
  "children": [
    {{
      "topic": "Branch 1",
      "children": [
        {{ "topic": "Sub-topic 1.1" }},
        {{ "topic": "Sub-topic 1.2" }}
      ]
    }},
    {{
      "topic": "Branch 2",
      "children": [
        {{ "topic": "Sub-topic 2.1" }}
      ]
    }}
  ]
}}

Return ONLY the JSON object, no other text."""

        response_text = _call_llm(system_prompt, user_message)

        try:
            json_str = response_text
            if "```json" in json_str:
                json_str = json_str.split("```json")[1].split("```")[0]
            elif "```" in json_str:
                json_str = json_str.split("```")[1].split("```")[0]
            mindmap = json.loads(json_str.strip())
        except json.JSONDecodeError:
            mindmap = {"topic": "Study Notes", "children": []}

        return MindmapResponse(
            mindmap=mindmap,
            concepts_extracted=concept_names,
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
            max_tokens=2000,
        )
        return response.choices[0].message.content
    except Exception as e:
        if "429" in str(e):
            key_rotator.mark_rate_limited(api_key)
            return _call_llm(system_prompt, user_message)
        raise
