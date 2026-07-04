"""
Mentora AI - Text Analyzer
Comprehensive NLP text analysis: readability, complexity, structure.
"""

import re
from typing import Optional

from config import settings


class TextAnalyzer:
    """Analyzes text using NLP techniques for readability, structure, and complexity."""

    def __init__(self):
        self._spacy_nlp = None

    @property
    def spacy_nlp(self):
        if self._spacy_nlp is None:
            try:
                import spacy
                self._spacy_nlp = spacy.load(settings.SPACY_MODEL)
            except Exception:
                self._spacy_nlp = None
        return self._spacy_nlp

    def analyze(self, text: str) -> dict:
        """Run comprehensive NLP analysis on the text."""
        return {
            "basic_stats": self._basic_stats(text),
            "readability": self._readability(text),
            "structure": self._structure_analysis(text),
            "complexity": self._complexity_analysis(text),
        }

    def _basic_stats(self, text: str) -> dict:
        """Extract basic text statistics."""
        words = text.split()
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]
        paragraphs = text.split('\n\n')

        return {
            "character_count": len(text),
            "word_count": len(words),
            "sentence_count": len(sentences),
            "paragraph_count": len(paragraphs),
            "avg_words_per_sentence": round(len(words) / max(len(sentences), 1), 1),
            "avg_sentence_length": round(len(text) / max(len(sentences), 1), 1),
        }

    def _readability(self, text: str) -> dict:
        """Calculate readability scores using NLP metrics."""
        words = text.split()
        sentences = re.split(r'[.!?]+', text)
        sentences = [s.strip() for s in sentences if s.strip()]

        if not words or not sentences:
            return {"level": "unknown", "score": 0}

        # Syllable count estimation
        total_syllables = sum(self._count_syllables(w) for w in words)

        # Flesch Reading Ease Score
        word_count = len(words)
        sent_count = len(sentences)

        if word_count > 0 and sent_count > 0:
            flesch = (
                206.835
                - 1.015 * (word_count / sent_count)
                - 84.6 * (total_syllables / word_count)
            )
        else:
            flesch = 0

        # Interpret score
        if flesch >= 80:
            level = "Very Easy"
        elif flesch >= 60:
            level = "Standard"
        elif flesch >= 40:
            level = "Fairly Difficult"
        elif flesch >= 20:
            level = "Difficult"
        else:
            level = "Very Difficult"

        return {
            "flesch_score": round(flesch, 1),
            "level": level,
            "avg_syllables_per_word": round(total_syllables / max(word_count, 1), 2),
        }

    def _structure_analysis(self, text: str) -> dict:
        """Analyze text structure using NLP patterns."""
        # Detect headings, lists, code blocks
        lines = text.split('\n')
        headings = [l for l in lines if l.strip().startswith('#')]
        list_items = [l for l in lines if l.strip().startswith(('- ', '* ', '1.', '2.', '3.'))]
        code_blocks = len(re.findall(r'```[\s\S]*?```', text))

        return {
            "headings_detected": len(headings),
            "list_items_detected": len(list_items),
            "code_blocks_detected": code_blocks,
            "has_structure": len(headings) > 0 or len(list_items) > 0,
        }

    def _complexity_analysis(self, text: str) -> dict:
        """Analyze vocabulary complexity using NLP."""
        words = re.findall(r'\b[a-zA-Z]+\b', text.lower())
        if not words:
            return {"vocabulary_richness": 0, "complex_word_ratio": 0}

        unique_words = set(words)
        complex_words = [w for w in words if self._count_syllables(w) >= 3]

        return {
            "unique_words": len(unique_words),
            "vocabulary_richness": round(len(unique_words) / len(words), 3),
            "complex_word_count": len(complex_words),
            "complex_word_ratio": round(len(complex_words) / len(words), 3),
        }

    @staticmethod
    def _count_syllables(word: str) -> int:
        """Estimate syllable count for a word (NLP heuristic)."""
        word = word.lower()
        if len(word) <= 3:
            return 1
        count = 0
        vowels = "aeiouy"
        if word[0] in vowels:
            count += 1
        for i in range(1, len(word)):
            if word[i] in vowels and word[i - 1] not in vowels:
                count += 1
        if word.endswith("e") and count > 1:
            count -= 1
        return max(count, 1)
