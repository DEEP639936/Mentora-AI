"""
Mentora AI - Document Processor
Handles loading and chunking of documents (PDF, TXT, Markdown).
"""

import os
from typing import Optional

from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.document_loaders import (
    PyPDFLoader,
    TextLoader,
)
from langchain_core.documents import Document

from config import settings


class DocumentProcessor:
    """Loads, parses, and chunks documents for RAG ingestion."""

    SUPPORTED_EXTENSIONS = {".pdf", ".txt", ".md", ".markdown"}

    def __init__(
        self,
        chunk_size: int = None,
        chunk_overlap: int = None,
    ):
        self.chunk_size = chunk_size or settings.CHUNK_SIZE
        self.chunk_overlap = chunk_overlap or settings.CHUNK_OVERLAP
        self.splitter = RecursiveCharacterTextSplitter(
            chunk_size=self.chunk_size,
            chunk_overlap=self.chunk_overlap,
            separators=["\n\n", "\n", ". ", " ", ""],
            length_function=len,
        )

    def load_document(self, file_path: str) -> list[Document]:
        """
        Load a document from file path.
        Supports PDF, TXT, and Markdown formats.
        """
        ext = os.path.splitext(file_path)[1].lower()

        if ext not in self.SUPPORTED_EXTENSIONS:
            raise ValueError(
                f"Unsupported file format: {ext}. "
                f"Supported: {self.SUPPORTED_EXTENSIONS}"
            )

        if ext == ".pdf":
            loader = PyPDFLoader(file_path)
        elif ext == ".txt":
            loader = TextLoader(file_path, encoding="utf-8")
        elif ext in (".md", ".markdown"):
            loader = TextLoader(file_path, encoding="utf-8")
        else:
            raise ValueError(f"No loader for extension: {ext}")

        documents = loader.load()

        # Add metadata
        filename = os.path.basename(file_path)
        for doc in documents:
            doc.metadata["source"] = filename
            doc.metadata["file_path"] = file_path
            doc.metadata["file_type"] = ext

        return documents

    def load_text(self, text: str, source_name: str = "user_input") -> list[Document]:
        """Create documents from raw text input."""
        doc = Document(
            page_content=text,
            metadata={
                "source": source_name,
                "file_type": ".txt",
            },
        )
        return [doc]

    def chunk_documents(self, documents: list[Document]) -> list[Document]:
        """Split documents into chunks for embedding."""
        chunks = self.splitter.split_documents(documents)

        # Add chunk index metadata
        for i, chunk in enumerate(chunks):
            chunk.metadata["chunk_index"] = i

        return chunks

    def process_file(self, file_path: str) -> list[Document]:
        """Full pipeline: load file → chunk into pieces."""
        documents = self.load_document(file_path)
        chunks = self.chunk_documents(documents)
        return chunks

    def process_text(self, text: str, source_name: str = "user_input") -> list[Document]:
        """Full pipeline: text → chunk into pieces."""
        documents = self.load_text(text, source_name)
        chunks = self.chunk_documents(documents)
        return chunks
