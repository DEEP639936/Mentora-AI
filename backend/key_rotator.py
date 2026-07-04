"""
Mentora AI - API Key Rotator
Supports multiple API keys with automatic failover on rate limits (429).
"""

import time
import threading
from config import settings


class ApiKeyRotator:
    """Rotates through multiple API keys, skipping exhausted ones."""

    def __init__(self, keys: list[str]):
        self.keys = keys if keys else [""]
        self.current_index = 0
        self.rate_limited: dict[str, float] = {}  # key -> retry_after timestamp
        self.lock = threading.Lock()

    def get_key(self) -> str:
        """Get the next available API key, skipping rate-limited ones."""
        with self.lock:
            now = time.time()
            # Clean up expired rate limits
            expired = [k for k, t in self.rate_limited.items() if now >= t]
            for k in expired:
                del self.rate_limited[k]

            # Try each key starting from current index
            for _ in range(len(self.keys)):
                key = self.keys[self.current_index % len(self.keys)]
                if key and key not in self.rate_limited:
                    return key
                self.current_index += 1

            # All keys rate-limited: return the one with earliest expiry
            if self.rate_limited:
                earliest_key = min(self.rate_limited, key=self.rate_limited.get)
                wait = self.rate_limited[earliest_key] - now
                if wait > 0:
                    time.sleep(min(wait, 5))  # Wait at most 5 seconds
                del self.rate_limited[earliest_key]
                return earliest_key

            return self.keys[0]

    def mark_rate_limited(self, key: str, retry_after: float = 60.0):
        """Mark a key as rate-limited for the given duration."""
        with self.lock:
            self.rate_limited[key] = time.time() + retry_after
            self.current_index += 1


# Global rotator instance
key_rotator = ApiKeyRotator(settings.api_keys)
