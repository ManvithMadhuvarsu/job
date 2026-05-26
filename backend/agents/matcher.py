"""Matching agent — scores jobs against candidate profile using Ollama embeddings + keyword overlap."""
from __future__ import annotations

import json
import logging
from pathlib import Path

from sqlalchemy import select, update

from backend.ai.ollama_client import get_ollama, cosine_similarity
from backend.database import AsyncSessionLocal, JobModel

logger = logging.getLogger("matcher")
PROFILE_PATH = Path(__file__).parent.parent / "data" / "profile.json"

SKILL_KEYWORDS: list[str] = [
    "python", "pytorch", "tensorflow", "scikit-learn", "numpy", "pandas",
    "hugging face", "transformers", "bert", "gpt", "llama", "langchain",
    "langgraph", "rag", "retrieval", "vector", "embeddings", "nlp", "nlu",
    "prompt engineering", "fine-tuning", "rlhf", "lora", "qlora",
    "agentic", "multi-agent", "tool calling", "mcp", "llm", "genai",
    "deep learning", "computer vision", "multimodal", "time series",
    "mlops", "docker", "kubernetes", "fastapi", "flask", "rest api",
    "kafka", "postgresql", "mongodb", "snowflake", "bigquery",
    "gcp", "vertex ai", "aws", "azure", "mlflow", "weights & biases",
    "machine learning", "data scientist", "data engineer", "applied scientist",
    "research", "autonomous", "agent", "rag engineer", "data science",
]


def _keyword_score(text: str) -> tuple[float, list[str]]:
    lower = text.lower()
    matched = [k for k in SKILL_KEYWORDS if k in lower]
    score = min(1.0, len(matched) / max(len(SKILL_KEYWORDS) * 0.3, 1))
    return score, matched


async def run_matching() -> dict:
    ollama = get_ollama()
    profile = json.loads(PROFILE_PATH.read_text())
    profile_text = f"{profile['summary']} Skills: {', '.join(profile['skills'][:30])}"

    # Try to get embedding — fall back to keyword-only if Ollama unavailable
    use_embedding = False
    profile_embedding: list[float] = []
    try:
        profile_embedding = await ollama.embed(profile_text)
        use_embedding = bool(profile_embedding)
    except Exception:
        pass

    async with AsyncSessionLocal() as db:
        # Match only unscored jobs (match_score == 0)
        jobs = list(await db.scalars(
            select(JobModel).where(JobModel.match_score == 0).limit(200)
        ))

    if not jobs:
        return {"matched": 0}

    scored = 0
    for job in jobs:
        job_text = f"{job.title} {job.company} {job.location} {job.summary or ''}"

        # Keyword score
        kw_score, matched_kws = _keyword_score(job_text)

        # Semantic score
        sem_score = 0.0
        if use_embedding and job_text.strip():
            try:
                job_embedding = await ollama.embed(job_text[:3000])
                sem_score = cosine_similarity(profile_embedding, job_embedding)
            except Exception:
                pass

        final_score = 0.5 * kw_score + 0.5 * sem_score if use_embedding else kw_score
        reasons = [f"Matched: {', '.join(matched_kws[:5])}"] if matched_kws else ["No strong keyword match"]

        async with AsyncSessionLocal() as db:
            await db.execute(
                update(JobModel)
                .where(JobModel.id == job.id)
                .values(match_score=round(final_score, 4), match_reasons=json.dumps(reasons))
            )
            await db.commit()
        scored += 1

    logger.info(f"Matcher: scored {scored} jobs (embedding={'on' if use_embedding else 'off'})")
    return {"matched": scored}
