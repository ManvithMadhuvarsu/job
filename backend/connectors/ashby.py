from __future__ import annotations

from datetime import datetime

import httpx

from backend.connectors.base import BaseConnector, RawJob


class AshbyConnector(BaseConnector):
    platform = "ashby"
    BASE = "https://api.ashbyhq.com/posting-api/job-board"

    async def fetch_jobs(self, company_slug: str, company_name: str) -> list[RawJob]:
        url = f"{self.BASE}/{company_slug}/postings"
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
        for item in data.get("results", data if isinstance(data, list) else []):
            title = item.get("title", "") or ""
            if not self._is_relevant_title(title):
                continue

            location = ""
            loc_obj = item.get("location", {}) or {}
            if isinstance(loc_obj, dict):
                location = loc_obj.get("locationStr", "") or loc_obj.get("city", "") or ""
            elif isinstance(loc_obj, str):
                location = loc_obj

            posted_raw = item.get("publishedDate", "") or ""
            posted_at = None
            try:
                posted_at = datetime.fromisoformat(posted_raw.replace("Z", "+00:00"))
            except Exception:
                pass

            desc = item.get("descriptionHtml", "") or item.get("description", "") or ""
            clean = desc.replace("<p>", "").replace("</p>", " ").replace("<br/>", " ")

            jobs.append(RawJob(
                external_id=f"ash_{company_slug}_{item.get('id', '')}",
                title=title,
                company=company_name,
                company_slug=company_slug,
                location=location or "India",
                url=item.get("applyUrl", item.get("jobUrl", f"https://jobs.ashbyhq.com/{company_slug}")),
                ats_platform="ashby",
                summary=clean[:300],
                description=clean[:2000],
                posted_at=posted_at,
                raw=item,
            ))
        return jobs
