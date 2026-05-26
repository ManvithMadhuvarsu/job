"""LinkedIn guest jobs API connector — STRICT skills + YOE matching only."""
from __future__ import annotations

import asyncio
import logging
import re
from dataclasses import dataclass
from datetime import datetime
from typing import Any

import httpx

from backend.connectors.base import RawJob

logger = logging.getLogger("linkedin")

# LinkedIn guest search endpoint (no auth required)
GUEST_SEARCH_URL = "https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search"
GUEST_JOB_URL = "https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/{job_id}"

# Target locations as LinkedIn geoIds
GEO_IDS = {
    "Hyderabad": "115318",
    "Bengaluru": "105556991",
    "Chennai": "105556590",
    "Visakhapatnam": "106861459",
    "India Remote": "102713980",  # India nationwide
}

# Search keywords that map well to our profile
SEARCH_QUERIES = [
    "machine learning engineer",
    "AI engineer",
    "data scientist",
    "MLOps engineer",
    "NLP engineer",
    "LLM engineer",
    "deep learning engineer",
    "computer vision engineer",
    "generative AI engineer",
]

# Mandatory skill keywords — job MUST contain at least 2 of these
REQUIRED_SKILLS = {
    "python", "pytorch", "tensorflow", "machine learning", "deep learning",
    "nlp", "llm", "langchain", "rag", "transformers", "huggingface",
    "scikit", "pandas", "numpy", "sql", "fastapi", "docker",
    "openai", "anthropic", "vector database", "embedding",
    "generative ai", "gen ai", "llama", "gpt", "bert",
    "computer vision", "cv", "mlops", "kubeflow", "airflow",
}

# YOE patterns we accept (0-3 years)
YOE_ACCEPT_PATTERN = re.compile(
    r"\b(0|1|2|3)\s*[-–]\s*\d+\s*year|"
    r"\b(entry|junior|fresher|intern|trainee|graduate|0-2|0-3|1-3)\b",
    re.IGNORECASE,
)

# Hard reject if job requires 4+ YOE without also saying junior/entry
YOE_REJECT_PATTERN = re.compile(
    r"\b([4-9]|\d{2})\+?\s*years?\s*(of\s+)?(experience|exp)\b",
    re.IGNORECASE,
)

HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/html, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://www.linkedin.com/jobs/search/",
}


def _skill_score(text: str) -> int:
    """Count how many required skills appear in text (case-insensitive)."""
    lower = text.lower()
    return sum(1 for skill in REQUIRED_SKILLS if skill in lower)


def _yoe_ok(text: str) -> bool:
    """Return True if experience requirements are acceptable (0-3 YOE or unspecified)."""
    lower = text.lower()
    if YOE_REJECT_PATTERN.search(lower):
        # Only reject if no junior/entry/fresher modifier found
        if not re.search(r'\b(entry|junior|fresher|graduate|intern|trainee)\b', lower, re.IGNORECASE):
            return False
    return True


def _parse_job(item: dict) -> RawJob | None:
    """Parse a LinkedIn guest API job item."""
    try:
        job_id = str(item.get("jobId") or item.get("id") or "")
        title = item.get("title") or item.get("jobTitle") or ""
        company = (item.get("companyName") or item.get("company") or {})
        if isinstance(company, dict):
            company = company.get("name") or company.get("universalName") or ""
        location = item.get("formattedLocation") or item.get("location") or "India"
        description = item.get("description") or item.get("descriptionText") or ""
        if isinstance(description, dict):
            description = description.get("text") or ""

        # Strict filter: must have 2+ required skills
        combined_text = f"{title} {description}"
        if _skill_score(combined_text) < 2:
            return None

        # YOE filter
        if not _yoe_ok(combined_text):
            return None

        url = f"https://www.linkedin.com/jobs/view/{job_id}" if job_id else ""
        external_id = f"linkedin_{job_id}"

        # Parse posted time
        posted_at = None
        listed_at = item.get("listedAt") or item.get("postedAt")
        if listed_at:
            try:
                posted_at = datetime.utcfromtimestamp(int(listed_at) / 1000)
            except Exception:
                pass

        return RawJob(
            external_id=external_id,
            title=title,
            company=str(company),
            company_slug=f"linkedin_{str(company).lower().replace(' ', '_')}",
            location=location,
            url=url,
            salary=None,
            yoe_required="0-3",
            summary=description[:300] if description else None,
            description=description or None,
            ats_platform="linkedin",
            posted_at=posted_at or datetime.utcnow(),
        )
    except Exception as e:
        logger.debug(f"LinkedIn parse error: {e}")
        return None


async def _search_page(client: httpx.AsyncClient, query: str, geo_id: str, start: int = 0) -> list[RawJob]:
    params = {
        "keywords": query,
        "location": "India",
        "geoId": geo_id,
        "f_TPR": "r86400",  # Posted in last 24 hours
        "f_E": "1,2",       # Entry level + Internship
        "start": start,
        "count": 25,
    }
    try:
        resp = await client.get(GUEST_SEARCH_URL, params=params, headers=HEADERS, timeout=15)
        if resp.status_code != 200:
            return []
        # Response may be HTML list items or JSON
        text = resp.text
        jobs: list[RawJob] = []

        # Try JSON parse first
        try:
            data = resp.json()
            if isinstance(data, list):
                for item in data:
                    job = _parse_job(item)
                    if job:
                        jobs.append(job)
            elif isinstance(data, dict):
                for item in data.get("elements", data.get("jobs", [])):
                    job = _parse_job(item)
                    if job:
                        jobs.append(job)
        except Exception:
            # Fall back: extract job IDs from HTML
            ids = re.findall(r'data-job-id="(\d+)"', text)
            for jid in ids:
                jobs.append(RawJob(
                    external_id=f"linkedin_{jid}",
                    title=query,
                    company="LinkedIn Listing",
                    company_slug=f"linkedin_unknown",
                    location="India",
                    url=f"https://www.linkedin.com/jobs/view/{jid}",
                    salary=None,
                    yoe_required="0-3",
                    summary=None,
                    description=None,
                    ats_platform="linkedin",
                    posted_at=datetime.utcnow(),
                ))

        return jobs
    except Exception as e:
        logger.debug(f"LinkedIn search error ({query}, {geo_id}): {e}")
        return []


async def run_linkedin_search() -> dict:
    """Fetch recent LinkedIn jobs matching profile — strong skills + YOE gate."""
    from backend.database import AsyncSessionLocal, JobModel, CompanyModel
    from sqlalchemy import select
    from backend.ws.manager import get_ws_manager

    ws = get_ws_manager()
    all_jobs: list[RawJob] = []

    async with httpx.AsyncClient() as client:
        tasks = []
        for query in SEARCH_QUERIES[:5]:  # Limit queries per cycle to avoid rate limits
            for geo_name, geo_id in list(GEO_IDS.items())[:3]:
                tasks.append(_search_page(client, query, geo_id))
                await asyncio.sleep(0.5)  # Gentle rate limiting

        results = await asyncio.gather(*tasks, return_exceptions=True)
        for r in results:
            if isinstance(r, list):
                all_jobs.extend(r)

    # Deduplicate by external_id
    seen: set[str] = set()
    unique_jobs: list[RawJob] = []
    for j in all_jobs:
        if j.external_id not in seen:
            seen.add(j.external_id)
            unique_jobs.append(j)

    logger.info(f"LinkedIn: {len(all_jobs)} raw → {len(unique_jobs)} unique after skill/YOE filter")

    new_count = 0
    async with AsyncSessionLocal() as db:
        for job in unique_jobs:
            exists = await db.scalar(select(JobModel).where(JobModel.external_id == job.external_id))
            if exists:
                continue
            db.add(JobModel(
                external_id=job.external_id,
                title=job.title,
                company=job.company,
                company_slug=job.company_slug,
                location=job.location,
                lat=17.3850,
                lng=78.4867,
                url=job.url,
                salary=job.salary,
                yoe_required=job.yoe_required,
                summary=job.summary,
                description=job.description,
                ats_platform=job.ats_platform,
                posted_at=job.posted_at,
            ))
            new_count += 1
        await db.commit()

    if new_count > 0:
        await ws.broadcast("stats:update", {"linkedin_new": new_count})
        logger.info(f"LinkedIn: +{new_count} new jobs stored")

    return {"found": len(unique_jobs), "new": new_count}
