from __future__ import annotations

import asyncio
import math
from functools import lru_cache

import httpx

from backend.config import get_settings

settings = get_settings()


class AsyncOllamaClient:
    def __init__(self):
        self.base_url = settings.ollama_base_url.rstrip("/")
        self.gen_model = settings.ollama_generation_model
        self.embed_model = settings.ollama_embedding_model
        self._client = httpx.AsyncClient(timeout=60.0)

    async def available_models(self) -> list[str]:
        try:
            r = await self._client.get(f"{self.base_url}/api/tags")
            return [m["name"] for m in r.json().get("models", [])]
        except Exception:
            return []

    async def is_reachable(self) -> bool:
        try:
            r = await self._client.get(f"{self.base_url}/api/tags", timeout=5)
            return r.status_code == 200
        except Exception:
            return False

    async def generate(self, prompt: str, system: str = "", max_tokens: int = 512) -> str:
        payload = {
            "model": self.gen_model,
            "prompt": prompt,
            "system": system,
            "stream": False,
            "options": {"temperature": 0.2, "num_ctx": 4096, "num_predict": max_tokens},
        }
        try:
            r = await self._client.post(f"{self.base_url}/api/generate", json=payload, timeout=120.0)
            r.raise_for_status()
            return r.json().get("response", "").strip()
        except Exception as e:
            return f"[Ollama unavailable: {e}]"

    async def embed(self, text: str) -> list[float]:
        payload = {"model": self.embed_model, "prompt": text[:6000]}
        r = await self._client.post(f"{self.base_url}/api/embeddings", json=payload, timeout=30.0)
        r.raise_for_status()
        return [float(x) for x in r.json().get("embedding", [])]

    async def status(self) -> dict:
        reachable = await self.is_reachable()
        if not reachable:
            return {"reachable": False, "models": [], "gen_model": self.gen_model, "embed_model": self.embed_model}
        models = await self.available_models()
        return {
            "reachable": True,
            "models": models,
            "gen_model": self.gen_model,
            "gen_ready": self.gen_model in models,
            "embed_model": self.embed_model,
            "embed_ready": self.embed_model in models,
        }


def cosine_similarity(a: list[float], b: list[float]) -> float:
    if not a or not b or len(a) != len(b):
        return 0.0
    dot = sum(x * y for x, y in zip(a, b))
    na = math.sqrt(sum(x * x for x in a))
    nb = math.sqrt(sum(y * y for y in b))
    return max(0.0, min(1.0, dot / (na * nb))) if na and nb else 0.0


_client_instance: AsyncOllamaClient | None = None


def get_ollama() -> AsyncOllamaClient:
    global _client_instance
    if _client_instance is None:
        _client_instance = AsyncOllamaClient()
    return _client_instance
