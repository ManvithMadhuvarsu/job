from __future__ import annotations

from datetime import datetime, timezone

import httpx

from backend.connectors.base import BaseConnector, RawJob


class LeverConnector(BaseConnector):
    platform = "lever"
    BASE = "https://api.lever.co/v0/postings"

    async def fetch_jobs(self, company_slug: str, company_name: str) -> list[RawJob]:
        url = f"{self.BASE}/{company_slug}?mode=json&limit=250"
        async with httpx.AsyncClient(timeout=20.0) as client:
            try:
                r = await client.get(url, headers={"User-Agent": "JobSearchBot/1.0"})
                if r.status_code in (404, 403):
                    return []
                r.raise_for_status()
                data = r.json()
            except Exception:
                return []

        jobs = []
        items = data if isinstance(data, list) else data.get("data", [])
        for item in items:
            location = ""
            categories = item.get("categories", {}) or {}
            location = categories.get("location", "") or item.get("workplaceType", "") or ""
            title = item.get("text", "") or ""
            if not self._is_relevant_title(title):
                continue

            ts = item.get("createdAt", 0) or 0
            posted_at = datetime.fromtimestamp(ts / 1000, tz=timezone.utc) if ts else None

            description_parts = item.get("descriptionPlain", "") or item.get("description", "") or ""
            summary = description_parts[:300]

            jobs.append(RawJob(
                external_id=f"lv_{company_slug}_{item.get('id', '')}",
                title=title,
                company=company_name,
                company_slug=company_slug,
                location=location or "India",
                url=item.get("hostedUrl", f"https://jobs.lever.co/{company_slug}"),
                ats_platform="lever",
                summary=summary,
                description=description_parts[:2000],
                posted_at=posted_at,
                raw=item,
            ))
        return jobs
