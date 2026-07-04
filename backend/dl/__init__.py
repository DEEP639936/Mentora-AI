"""
Mentora AI - Deep Learning Module
Provides DL-powered features: semantic similarity, text classification, embeddings.
"""

from .model_manager import DLModelManager
from .inference import DLInference

__all__ = ["DLModelManager", "DLInference"]
