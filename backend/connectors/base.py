from __future__ import annotations

from abc import ABC, abstractmethod
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any


@dataclass
class RawJob:
    external_id: str
    title: str
    company: str
    company_slug: str
    location: str
    url: str
    ats_platform: str
    salary: str = ""
    yoe_required: str = ""
    summary: str = ""
    description: str = ""
    posted_at: datetime | None = None
    lat: float | None = None
    lng: float | None = None
    raw: dict[str, Any] = field(default_factory=dict)


class BaseConnector(ABC):
    platform: str = "unknown"

    @abstractmethod
    async def fetch_jobs(self, company_slug: str, company_name: str) -> list[RawJob]:
        ...

    def _is_relevant_location(self, location: str) -> bool:
        targets = {
            "hyderabad", "bengaluru", "bangalore", "chennai",
            "visakhapatnam", "vizag", "amaravati", "remote",
            "india", "anywhere",
        }
        loc_lower = location.lower()
        return any(t in loc_lower for t in targets)

    def _is_relevant_title(self, title: str) -> bool:
        keywords = {
            "ml", "machine learning", "ai", "artificial intelligence",
            "data science", "data scientist", "nlp", "deep learning",
            "llm", "genai", "generative", "mlops", "data engineer",
            "computer vision", "rag", "agentic", "pytorch", "tensorflow",
            "research", "applied scientist", "analytics", "intern",
        }
        title_lower = title.lower()
        return any(k in title_lower for k in keywords)
