"""
Mentora AI - Keyword & Concept Extractor
Uses NLP (spaCy NER + dependency parsing) and Deep Learning for concept extraction.
"""

from typing import Optional
from collections import Counter

from config import settings


class KeywordExtractor:
    """Extracts key concepts, keywords, and named entities using NLP."""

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
                    print(f"[KeywordExtractor] spaCy not available: {e}")
                    self._spacy_nlp = None
        return self._spacy_nlp

    def extract_keywords(self, text: str, top_n: int = 15) -> list[dict]:
        """
        Extract key terms using NLP POS tagging and frequency analysis.
        Returns list of keywords with importance scores.
        """
        if self.spacy_nlp is None:
            return self._simple_keywords(text, top_n)

        doc = self.spacy_nlp(text)

        # Extract noun phrases and important words
        keywords = Counter()
        for chunk in doc.noun_chunks:
            # Filter out stop words and short phrases
            clean = chunk.text.strip().lower()
            if len(clean) > 2 and not all(t.is_stop for t in chunk):
                keywords[clean] += 2  # Noun phrases get higher weight

        for token in doc:
            if (not token.is_stop and not token.is_punct
                    and token.pos_ in ("NOUN", "VERB", "ADJ", "PROPN")
                    and len(token.text) > 2):
                keywords[token.text.lower()] += 1

        # Format results
        total = sum(keywords.values())
        results = []
        for word, count in keywords.most_common(top_n):
            results.append({
                "keyword": word,
                "frequency": count,
                "importance": round(count / total, 3) if total > 0 else 0,
            })

        return results

    def extract_entities(self, text: str) -> list[dict]:
        """
        Extract named entities using NLP (Named Entity Recognition).
        Identifies people, organizations, dates, concepts, etc.
        """
        if self.spacy_nlp is None:
            return []

        doc = self.spacy_nlp(text)

        entities = []
        seen = set()
        for ent in doc.ents:
            key = (ent.text, ent.label_)
            if key not in seen:
                seen.add(key)
                entities.append({
                    "text": ent.text,
                    "label": ent.label_,
                    "description": spacy_explain(ent.label_),
                    "start": ent.start_char,
                    "end": ent.end_char,
                })

        return entities

    def extract_concepts(self, text: str, top_n: int = 10) -> list[dict]:
        """
        Extract key concepts combining NLP keyword extraction and NER.
        Provides a unified view of important topics in the text.
        """
        keywords = self.extract_keywords(text, top_n=top_n)
        entities = self.extract_entities(text)

        # Merge: entities get higher importance
        concept_map = {}
        for kw in keywords:
            concept_map[kw["keyword"]] = {
                "concept": kw["keyword"],
                "type": "keyword",
                "importance": kw["importance"],
            }

        for ent in entities:
            key = ent["text"].lower()
            if key in concept_map:
                concept_map[key]["type"] = "named_entity"
                concept_map[key]["importance"] = min(
                    concept_map[key]["importance"] + 0.1, 1.0
                )
            else:
                concept_map[key] = {
                    "concept": ent["text"],
                    "type": "named_entity",
                    "importance": 0.5,
                    "entity_label": ent["label"],
                }

        # Sort by importance
        concepts = sorted(
            concept_map.values(),
            key=lambda x: x["importance"],
            reverse=True,
        )[:top_n]

        return concepts

    def _simple_keywords(self, text: str, top_n: int = 15) -> list[dict]:
        """Fallback keyword extraction without spaCy."""
        import re
        words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
        stop_words = {
            "the", "and", "for", "are", "but", "not", "you", "all",
            "can", "had", "her", "was", "one", "our", "out", "has",
            "have", "been", "from", "this", "that", "with", "they",
            "will", "what", "when", "make", "like", "just", "over",
        }
        filtered = [w for w in words if w not in stop_words]
        counter = Counter(filtered)
        total = sum(counter.values())
        return [
            {"keyword": w, "frequency": c, "importance": round(c / total, 3)}
            for w, c in counter.most_common(top_n)
        ]


def spacy_explain(label: str) -> str:
    """Human-readable description of spaCy NER labels."""
    labels = {
        "PERSON": "Person",
        "ORG": "Organization",
        "GPE": "Location",
        "DATE": "Date",
        "TIME": "Time",
        "MONEY": "Monetary value",
        "PERCENT": "Percentage",
        "PRODUCT": "Product",
        "EVENT": "Event",
        "WORK_OF_ART": "Work of art",
        "LAW": "Law/Legal document",
        "LANGUAGE": "Language",
        "NORP": "Nationality/Group",
        "FAC": "Facility",
        "LOC": "Location",
        "QUANTITY": "Quantity",
    }
    return labels.get(label, label)
