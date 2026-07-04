"""
Mentora AI - NLP Summarizer
Uses extractive and abstractive summarization techniques.
"""

import re
from typing import Optional

from config import settings
from key_rotator import key_rotator
from openai import OpenAI


class NLPSummarizer:
    """
    Hybrid summarizer combining NLP extractive techniques with
    LLM abstractive summarization for high-quality study summaries.
    """

    def __init__(self):
        self._spacy_nlp = None

    @property
    def spacy_nlp(self):
        """Lazy-load spaCy NLP model."""
        if self._spacy_nlp is None:
            try:
                import spacy
                self._spacy_nlp = spacy.load(settings.SPACY_MODEL)
            except Exception:
                try:
                    import spacy
                    spacy.download(settings.SPACY_MODEL)
                    self._spacy_nlp = spacy.load(settings.SPACY_MODEL)
                except Exception as e:
                    print(f"[NLPSummarizer] spaCy not available: {e}")
                    self._spacy_nlp = None
        return self._spacy_nlp

    def extractive_summary(self, text: str, num_sentences: int = 5) -> str:
        """
        Extractive summarization using NLP (spaCy).
        Selects the most important sentences based on keyword frequency.
        """
        if self.spacy_nlp is None:
            return self._simple_extractive(text, num_sentences)

        doc = self.spacy_nlp(text)

        # Calculate word frequencies (excluding stop words)
        word_freq = {}
        for token in doc:
            if not token.is_stop and not token.is_punct and token.pos_ in ("NOUN", "VERB", "ADJ"):
                word_freq[token.text.lower()] = word_freq.get(token.text.lower(), 0) + 1

        # Score sentences by word frequency
        sentences = list(doc.sents)
        sentence_scores = {}
        for i, sent in enumerate(sentences):
            score = 0
            for token in sent:
                if token.text.lower() in word_freq:
                    score += word_freq[token.text.lower()]
            if len(sent) > 0:
                score /= len(sent)
            sentence_scores[i] = score

        # Get top sentences
        top_indices = sorted(
            sentence_scores, key=sentence_scores.get, reverse=True
        )[:num_sentences]
        top_indices.sort()  # Maintain original order

        summary = " ".join(str(sentences[i]) for i in top_indices)
        return summary

    def abstractive_summary(
        self,
        text: str,
        style: str = "bullet_points",
        context_docs: Optional[list[dict]] = None,
    ) -> str:
        """
        Abstractive summarization using DeepSeek LLM.
        Generates new text that captures key concepts.
        """
        context_section = ""
        if context_docs:
            context_section = "\n\nREFERENCE MATERIAL:\n" + "\n".join(
                f"[{d.get('source', 'unknown')}]: {d.get('content', '')}"
                for d in context_docs
            )

        style_instructions = {
            "bullet_points": "Create a bullet-point summary with key concepts and definitions.",
            "paragraph": "Write a concise paragraph summary covering main ideas.",
            "study_notes": "Create structured study notes with headings, definitions, and examples.",
            "cornell": "Create Cornell Notes format with: Key Questions | Notes | Summary.",
        }

        system_prompt = (
            "You are Mentora AI, an expert study assistant. "
            "Use NLP techniques to identify key concepts, relationships, and hierarchies in the text. "
            + style_instructions.get(style, style_instructions["bullet_points"])
        )

        user_message = f"""Summarize the following text:{context_section}

TEXT TO SUMMARIZE:
{text}

Provide a clear, well-organized summary that captures all key concepts."""

        return self._call_llm(system_prompt, user_message)

    def _simple_extractive(self, text: str, num_sentences: int = 5) -> str:
        """Fallback extractive summarization without spaCy."""
        sentences = re.split(r'(?<=[.!?])\s+', text)
        sentences = [s for s in sentences if len(s) > 20]
        return " ".join(sentences[:num_sentences])

    def _call_llm(self, system_prompt: str, user_message: str) -> str:
        """Call DeepSeek LLM via OpenAI-compatible API."""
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
                return self._call_llm(system_prompt, user_message)
            raise
