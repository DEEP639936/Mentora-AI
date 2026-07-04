"""
Mentora AI - RAG Pipeline
Orchestrates the full Retrieval-Augmented Generation workflow:
  Query → Embed → Retrieve → Augment Prompt → Generate Response
"""

import json
from typing import Optional

from openai import OpenAI

from config import settings
from key_rotator import key_rotator
from .document_processor import DocumentProcessor
from .vectorstore import VectorStore


class RAGPipeline:
    """
    Full RAG pipeline that combines retrieval with LLM generation.
    Uses Deep Learning embeddings for semantic search and DeepSeek for generation.
    """

    def __init__(self):
        self.processor = DocumentProcessor()
        self.vectorstore = VectorStore()

    def ingest_file(self, file_path: str) -> dict:
        """Ingest a document file into the RAG pipeline."""
        chunks = self.processor.process_file(file_path)

        texts = [chunk.page_content for chunk in chunks]
        metadatas = [chunk.metadata for chunk in chunks]

        self.vectorstore.add_documents(texts=texts, metadatas=metadatas)

        return {
            "status": "success",
            "filename": chunks[0].metadata.get("source", "unknown") if chunks else "unknown",
            "chunks_created": len(chunks),
            "total_characters": sum(len(t) for t in texts),
        }

    def ingest_text(self, text: str, source_name: str = "user_input") -> dict:
        """Ingest raw text into the RAG pipeline."""
        chunks = self.processor.process_text(text, source_name)

        texts = [chunk.page_content for chunk in chunks]
        metadatas = [chunk.metadata for chunk in chunks]

        self.vectorstore.add_documents(texts=texts, metadatas=metadatas)

        return {
            "status": "success",
            "source": source_name,
            "chunks_created": len(chunks),
            "total_characters": sum(len(t) for t in texts),
        }

    def query(
        self,
        question: str,
        top_k: int = None,
        system_prompt: str = None,
    ) -> dict:
        """
        RAG Query Pipeline:
        1. Embed the question using sentence-transformers (Deep Learning)
        2. Retrieve relevant chunks from ChromaDB
        3. Augment the prompt with retrieved context
        4. Generate response using DeepSeek LLM
        """
        top_k = top_k or settings.TOP_K_RESULTS

        # Step 1 & 2: Semantic retrieval using DL embeddings
        retrieved_docs = self.vectorstore.similarity_search(question, top_k=top_k)

        # Step 3: Build context from retrieved documents
        context_parts = []
        sources = []
        for i, doc in enumerate(retrieved_docs):
            context_parts.append(f"[Source {i+1}]: {doc['content']}")
            sources.append({
                "index": i + 1,
                "source": doc["metadata"].get("source", "unknown"),
                "relevance": round(doc["relevance_score"], 3),
            })

        context = "\n\n".join(context_parts) if context_parts else "No relevant documents found."

        # Step 4: Generate response using LLM with RAG context
        if system_prompt is None:
            system_prompt = (
                "You are Mentora AI, an intelligent study assistant. "
                "Answer the student's question based on the provided context from their study materials. "
                "If the context doesn't contain enough information, say so and provide general knowledge. "
                "Always cite which source(s) your answer comes from."
            )

        user_message = f"""Based on the following study material context, answer the question.

CONTEXT FROM STUDY MATERIALS:
{context}

STUDENT'S QUESTION: {question}

Provide a clear, well-structured answer. Reference the source numbers [Source 1], [Source 2], etc. where applicable."""

        response = self._call_llm(system_prompt, user_message)

        return {
            "answer": response,
            "sources": sources,
            "chunks_retrieved": len(retrieved_docs),
            "question": question,
        }

    def _call_llm(self, system_prompt: str, user_message: str) -> str:
        """Call the DeepSeek LLM via OpenAI-compatible API."""
        api_key = key_rotator.get_key()

        base_url = settings.OPENAI_BASE_URL
        # Resolve shorthand prefixes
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
                temperature=0.7,
                max_tokens=2000,
            )
            return response.choices[0].message.content
        except Exception as e:
            error_str = str(e)
            if "429" in error_str:
                key_rotator.mark_rate_limited(api_key)
                # Retry with next key
                return self._call_llm(system_prompt, user_message)
            raise

    def get_stats(self) -> dict:
        """Get pipeline statistics."""
        return self.vectorstore.get_stats()
