"""
Mentora AI - Deep Learning Model Manager
Manages loading and lifecycle of DL models (sentence-transformers, classifiers).
"""

import os
from typing import Optional

from config import settings


class DLModelManager:
    """
    Manages Deep Learning models used in Mentora AI.
    Handles model loading, caching, and resource management.
    """

    _instance = None

    def __new__(cls):
        """Singleton pattern to avoid loading models multiple times."""
        if cls._instance is None:
            cls._instance = super().__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._initialized = True
        self._embedding_model = None
        self._embedding_model_name = None

    @property
    def embedding_model(self):
        """
        Load sentence-transformers embedding model (Deep Learning).
        Uses all-MiniLM-L6-v2 by default — a lightweight DL model
        that produces 384-dimensional semantic embeddings.
        """
        model_name = settings.EMBEDDING_MODEL
        if self._embedding_model is not None and self._embedding_model_name == model_name:
            return self._embedding_model

        try:
            from sentence_transformers import SentenceTransformer
            print(f"[DL] Loading sentence-transformers model: {model_name}")
            self._embedding_model = SentenceTransformer(model_name)
            self._embedding_model_name = model_name
            print(f"[DL] Model loaded. Dimension: {self._embedding_model.get_sentence_embedding_dimension()}")
        except Exception as e:
            print(f"[DL] Failed to load sentence-transformers: {e}")
            self._embedding_model = None

        return self._embedding_model

    def get_model_info(self) -> dict:
        """Get information about loaded DL models."""
        info = {
            "embedding_model": settings.EMBEDDING_MODEL,
            "embedding_loaded": self._embedding_model is not None,
        }
        if self._embedding_model is not None:
            info["embedding_dimension"] = self._embedding_model.get_sentence_embedding_dimension()
        return info

    def clear_models(self):
        """Clear loaded models to free memory."""
        self._embedding_model = None
        self._embedding_model_name = None
