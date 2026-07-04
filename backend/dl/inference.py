"""
Mentora AI - Deep Learning Inference
Provides DL-powered inference: semantic similarity, text classification, embeddings.
"""

import numpy as np
from typing import Optional

from config import settings
from .model_manager import DLModelManager


class DLInference:
    """
    Deep Learning inference engine for Mentora AI features.
    Uses sentence-transformers for semantic embeddings and similarity.
    """

    def __init__(self):
        self.model_manager = DLModelManager()

    def compute_similarity(self, text1: str, text2: str) -> float:
        """
        Compute semantic similarity between two texts using Deep Learning.
        Returns a score between 0 (unrelated) and 1 (identical meaning).
        """
        model = self.model_manager.embedding_model
        if model is None:
            return self._fallback_similarity(text1, text2)

        embeddings = model.encode([text1, text2])
        similarity = self._cosine_similarity(embeddings[0], embeddings[1])
        return float(similarity)

    def compute_similarity_matrix(self, texts: list[str]) -> list[list[float]]:
        """
        Compute pairwise semantic similarity matrix using Deep Learning.
        Useful for clustering related concepts or finding duplicates.
        """
        model = self.model_manager.embedding_model
        if model is None:
            return [[self._fallback_similarity(t1, t2) for t2 in texts] for t1 in texts]

        embeddings = model.encode(texts)
        n = len(texts)
        matrix = [[0.0] * n for _ in range(n)]

        for i in range(n):
            for j in range(n):
                matrix[i][j] = float(self._cosine_similarity(embeddings[i], embeddings[j]))

        return matrix

    def get_embeddings(self, texts: list[str]) -> list[list[float]]:
        """
        Generate semantic embeddings using Deep Learning (sentence-transformers).
        These embeddings capture the meaning of text in a dense vector space.
        """
        model = self.model_manager.embedding_model
        if model is None:
            # Return pseudo-embeddings as fallback
            return self._fallback_embeddings(texts)

        embeddings = model.encode(texts)
        return embeddings.tolist()

    def cluster_concepts(self, concepts: list[str], threshold: float = 0.7) -> list[list[str]]:
        """
        Cluster related concepts using DL semantic similarity.
        Groups concepts that have similarity above the threshold.
        """
        if len(concepts) <= 1:
            return [concepts]

        matrix = self.compute_similarity_matrix(concepts)

        # Simple agglomerative clustering
        clusters = []
        assigned = set()

        for i in range(len(concepts)):
            if i in assigned:
                continue
            cluster = [concepts[i]]
            assigned.add(i)
            for j in range(i + 1, len(concepts)):
                if j not in assigned and matrix[i][j] >= threshold:
                    cluster.append(concepts[j])
                    assigned.add(j)
            clusters.append(cluster)

        return clusters

    def rank_by_relevance(self, query: str, documents: list[str], top_k: int = 5) -> list[dict]:
        """
        Rank documents by semantic relevance to a query using Deep Learning.
        Used in RAG pipeline for retrieval and in study features.
        """
        if not documents:
            return []

        model = self.model_manager.embedding_model
        if model is None:
            return [{"document": d, "relevance": 0.5, "index": i}
                    for i, d in enumerate(documents[:top_k])]

        query_embedding = model.encode([query])
        doc_embeddings = model.encode(documents)

        scores = []
        for i, doc_emb in enumerate(doc_embeddings):
            sim = float(self._cosine_similarity(query_embedding[0], doc_emb))
            scores.append({"document": documents[i], "relevance": sim, "index": i})

        scores.sort(key=lambda x: x["relevance"], reverse=True)
        return scores[:top_k]

    @staticmethod
    def _cosine_similarity(vec1, vec2) -> float:
        """Compute cosine similarity between two vectors."""
        vec1 = np.array(vec1)
        vec2 = np.array(vec2)
        dot = np.dot(vec1, vec2)
        norm1 = np.linalg.norm(vec1)
        norm2 = np.linalg.norm(vec2)
        if norm1 == 0 or norm2 == 0:
            return 0.0
        return dot / (norm1 * norm2)

    @staticmethod
    def _fallback_similarity(text1: str, text2: str) -> float:
        """Jaccard similarity fallback when DL model is not available."""
        words1 = set(text1.lower().split())
        words2 = set(text2.lower().split())
        if not words1 or not words2:
            return 0.0
        intersection = words1 & words2
        union = words1 | words2
        return len(intersection) / len(union)

    @staticmethod
    def _fallback_embeddings(texts: list[str], dim: int = 384) -> list[list[float]]:
        """Simple hash-based fallback embeddings."""
        result = []
        for text in texts:
            vec = np.zeros(dim, dtype=np.float32)
            for i, ch in enumerate(text[:dim]):
                vec[i % dim] += ord(ch) / 255.0
            norm = np.linalg.norm(vec)
            if norm > 0:
                vec = vec / norm
            result.append(vec.tolist())
        return result
