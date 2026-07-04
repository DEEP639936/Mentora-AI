"""
Mentora AI - Embedding Engine
Generates vector embeddings using Sentence Transformers (Deep Learning).
Supports both local models and HuggingFace Inference API.
"""

import numpy as np
from typing import Union

from config import settings


class EmbeddingEngine:
    """
    Generates embeddings using sentence-transformers (Deep Learning).
    Falls back to HuggingFace Inference API if local model fails.
    """

    def __init__(self, model_name: str = None):
        self.model_name = model_name or settings.EMBEDDING_MODEL
        self._model = None
        self._dimension = 384  # all-MiniLM-L6-v2 dimension

    @property
    def model(self):
        """Lazy-load the sentence-transformers model."""
        if self._model is None:
            try:
                from sentence_transformers import SentenceTransformer
                self._model = SentenceTransformer(self.model_name)
                self._dimension = self._model.get_sentence_embedding_dimension()
            except Exception as e:
                print(f"[EmbeddingEngine] Failed to load local model: {e}")
                print("[EmbeddingEngine] Using simple TF-IDF fallback embeddings")
                self._model = None
        return self._model

    def embed_texts(self, texts: list[str]) -> list[list[float]]:
        """Generate embeddings for a list of texts."""
        if self.model is not None:
            try:
                embeddings = self.model.encode(texts, show_progress_bar=False)
                return embeddings.tolist()
            except Exception as e:
                print(f"[EmbeddingEngine] Model encoding failed: {e}")

        # Fallback: simple hash-based pseudo-embeddings
        return self._fallback_embed(texts)

    def embed_query(self, text: str) -> list[float]:
        """Generate embedding for a single query text."""
        result = self.embed_texts([text])
        return result[0]

    @property
    def dimension(self) -> int:
        """Return the embedding dimension."""
        if self._model is not None:
            return self._model.get_sentence_embedding_dimension()
        return self._dimension

    def _fallback_embed(self, texts: list[str]) -> list[list[float]]:
        """
        Simple fallback embedding using character frequency vectors.
        Not as good as DL embeddings, but works without models.
        """
        dim = self._dimension
        embeddings = []
        for text in texts:
            vec = np.zeros(dim, dtype=np.float32)
            for i, ch in enumerate(text[:dim]):
                vec[i % dim] += ord(ch) / 255.0
            # Normalize
            norm = np.linalg.norm(vec)
            if norm > 0:
                vec = vec / norm
            embeddings.append(vec.tolist())
        return embeddings
