"""
Mentora AI - Vector Store (ChromaDB)
Manages vector storage and similarity search using ChromaDB.
"""

import os
from typing import Optional

import chromadb
from chromadb.config import Settings as ChromaSettings

from config import settings
from .embeddings import EmbeddingEngine


class VectorStore:
    """ChromaDB-based vector store for document embeddings with semantic search."""

    def __init__(self, persist_dir: str = None):
        self.persist_dir = persist_dir or settings.CHROMA_PERSIST_DIR
        os.makedirs(self.persist_dir, exist_ok=True)

        self.embedding_engine = EmbeddingEngine()

        # Initialize ChromaDB client
        self.client = chromadb.PersistentClient(
            path=self.persist_dir,
        )

        # Default collection for study documents
        self.collection = self.client.get_or_create_collection(
            name="mentora_documents",
            metadata={"hnsw:space": "cosine"},
        )

    def add_documents(
        self,
        texts: list[str],
        metadatas: Optional[list[dict]] = None,
        ids: Optional[list[str]] = None,
    ):
        """Add document chunks to the vector store."""
        if not texts:
            return

        # Generate embeddings using Deep Learning (sentence-transformers)
        embeddings = self.embedding_engine.embed_texts(texts)

        # Generate IDs if not provided
        if ids is None:
            existing = self.collection.count()
            ids = [f"doc_{existing + i}" for i in range(len(texts))]

        # Ensure metadatas format
        if metadatas is None:
            metadatas = [{} for _ in texts]

        self.collection.add(
            ids=ids,
            embeddings=embeddings,
            documents=texts,
            metadatas=metadatas,
        )

    def similarity_search(
        self,
        query: str,
        top_k: int = None,
    ) -> list[dict]:
        """
        Perform semantic similarity search using Deep Learning embeddings.
        Returns top-k most relevant document chunks.
        """
        top_k = top_k or settings.TOP_K_RESULTS

        # Embed the query using the same DL model
        query_embedding = self.embedding_engine.embed_query(query)

        results = self.collection.query(
            query_embeddings=[query_embedding],
            n_results=min(top_k, self.collection.count() or 1),
        )

        # Format results
        documents = []
        if results and results["documents"]:
            for i, doc in enumerate(results["documents"][0]):
                metadata = results["metadatas"][0][i] if results["metadatas"] else {}
                distance = results["distances"][0][i] if results["distances"] else 0
                documents.append({
                    "content": doc,
                    "metadata": metadata,
                    "relevance_score": 1 - distance,  # Convert distance to similarity
                })

        return documents

    def delete_collection(self, name: str = "mentora_documents"):
        """Delete a collection (for cleanup)."""
        try:
            self.client.delete_collection(name)
        except Exception:
            pass

    def clear_all(self):
        """Clear all documents from the store."""
        self.delete_collection()
        self.collection = self.client.get_or_create_collection(
            name="mentora_documents",
            metadata={"hnsw:space": "cosine"},
        )

    def get_stats(self) -> dict:
        """Get vector store statistics."""
        return {
            "total_documents": self.collection.count(),
            "collection_name": self.collection.name,
            "persist_directory": self.persist_dir,
        }
