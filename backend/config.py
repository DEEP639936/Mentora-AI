"""
Mentora AI - Configuration Module
Loads all settings from environment variables with sensible defaults.
"""

import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    """Application settings loaded from environment variables."""

    # ─── API Keys ───
    # Comma-separated for key rotation (e.g., "key1,key2,key3")
    OPENAI_API_KEY: str = os.getenv("OPENAI_API_KEY", "")
    OPENAI_BASE_URL: str = os.getenv("OPENAI_BASE_URL", "https://integrate.api.nvidia.com/v1")
    OPENAI_MODEL: str = os.getenv("OPENAI_MODEL", "deepseek-ai/deepseek-v4-pro")

    # ─── HuggingFace (for embeddings & NLP) ───
    HUGGINGFACE_API_KEY: str = os.getenv("HUGGINGFACE_API_KEY", "")

    # ─── Server ───
    HOST: str = os.getenv("HOST", "0.0.0.0")
    PORT: int = int(os.getenv("PORT", "8000"))
    CORS_ORIGINS: list = os.getenv(
        "CORS_ORIGINS", "http://localhost:3000,http://localhost:3001"
    ).split(",")

    # ─── RAG Settings ───
    CHROMA_PERSIST_DIR: str = os.getenv("CHROMA_PERSIST_DIR", "./data/chroma_db")
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "./data/uploads")
    CHUNK_SIZE: int = int(os.getenv("CHUNK_SIZE", "1000"))
    CHUNK_OVERLAP: int = int(os.getenv("CHUNK_OVERLAP", "200"))
    TOP_K_RESULTS: int = int(os.getenv("TOP_K_RESULTS", "4"))
    EMBEDDING_MODEL: str = os.getenv(
        "EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"
    )

    # ─── NLP Settings ───
    SPACY_MODEL: str = os.getenv("SPACY_MODEL", "en_core_web_sm")

    # ─── Key Rotation ───
    @property
    def api_keys(self) -> list[str]:
        """Return list of API keys for rotation."""
        keys = [k.strip() for k in self.OPENAI_API_KEY.split(",") if k.strip()]
        return keys if keys else [""]


settings = Settings()
