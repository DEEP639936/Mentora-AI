"""
Mentora AI - URL Fetch API Endpoint
Fetches and processes web content using NLP for extraction.
"""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

import httpx
from nlp.keyword_extractor import KeywordExtractor
from nlp.text_analyzer import TextAnalyzer

router = APIRouter()

keyword_extractor = KeywordExtractor()
text_analyzer = TextAnalyzer()


class URLFetchRequest(BaseModel):
    url: str
    extract_keywords: bool = True


class URLFetchResponse(BaseModel):
    content: str
    title: str = ""
    keywords: list = []
    analysis: Optional[dict] = None


@router.post("/fetch-url", response_model=URLFetchResponse)
async def fetch_url(request: URLFetchRequest):
    """
    Fetch and process web content using NLP.
    Extracts text, keywords, and analyzes readability.
    """
    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.get(
                request.url,
                headers={"User-Agent": "MentoraAI/1.0 Study Assistant"},
            )
            response.raise_for_status()
            html = response.text

        # Extract text from HTML
        content = _extract_text_from_html(html)
        title = _extract_title(html)

        result = URLFetchResponse(
            content=content[:5000],  # Limit content size
            title=title,
        )

        # NLP: Extract keywords
        if request.extract_keywords and content:
            keywords = keyword_extractor.extract_keywords(content, top_n=15)
            result.keywords = [k["keyword"] for k in keywords]

            # NLP: Analyze text
            result.analysis = text_analyzer.analyze(content[:3000])

        return result

    except httpx.HTTPError as e:
        raise HTTPException(status_code=400, detail=f"Failed to fetch URL: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def _extract_text_from_html(html: str) -> str:
    """Extract readable text from HTML using simple parsing."""
    import re
    # Remove scripts and styles
    html = re.sub(r'<script[^>]*>[\s\S]*?</script>', '', html, flags=re.IGNORECASE)
    html = re.sub(r'<style[^>]*>[\s\S]*?</style>', '', html, flags=re.IGNORECASE)
    # Remove HTML tags
    html = re.sub(r'<[^>]+>', ' ', html)
    # Clean up whitespace
    html = re.sub(r'\s+', ' ', html).strip()
    return html


def _extract_title(html: str) -> str:
    """Extract page title from HTML."""
    import re
    match = re.search(r'<title[^>]*>(.*?)</title>', html, re.IGNORECASE | re.DOTALL)
    return match.group(1).strip() if match else ""
